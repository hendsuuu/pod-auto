/**
 * Re-render all existing mockups using the new base template images.
 * This finds approved designs with existing mockup assets and re-composites them.
 *
 * Run: npx tsx scripts/rerender-mockups.mts
 */
import { readFileSync } from "fs";
import { resolve } from "path";
import sharp from "sharp";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from "uuid";

// ── Load .env ──────────────────────────────────────────
const envContent = readFileSync(resolve(".env"), "utf-8");
for (const line of envContent.split("\n")) {
  const t = line.trim();
  if (!t || t.startsWith("#")) continue;
  const eq = t.indexOf("=");
  if (eq === -1) continue;
  const k = t.slice(0, eq).trim();
  const v = t
    .slice(eq + 1)
    .trim()
    .replace(/^['"]|['"]$/g, "");
  if (k && !process.env[k]) process.env[k] = v;
}

const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});
const BUCKET = process.env.R2_BUCKET_NAME!;
const PUBLIC_URL = process.env.R2_PUBLIC_URL!;

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL });
const db = new PrismaClient({ adapter });

interface MockupConfig {
  output: {
    width: number;
    height: number;
    format: "jpg" | "png";
    quality: number;
  };
  printArea: { x: number; y: number; w: number; h: number };
  scaleMode: "contain" | "cover";
  anchor: string;
  realism: { shadowOpacity: number; shadowBlur: number; noise: number };
}

async function renderMockup(
  baseImageBuffer: Buffer,
  printFileBuffer: Buffer,
  config: MockupConfig,
): Promise<Buffer> {
  const { output, printArea, scaleMode, realism } = config;

  const resizedPrint = await sharp(printFileBuffer)
    .resize(printArea.w, printArea.h, {
      fit: scaleMode === "contain" ? "inside" : "cover",
      position: "centre",
    })
    .toBuffer();

  const resizedMeta = await sharp(resizedPrint).metadata();
  const rw = resizedMeta.width || printArea.w;
  const rh = resizedMeta.height || printArea.h;

  const offsetX = printArea.x + Math.floor((printArea.w - rw) / 2);
  const offsetY = printArea.y + Math.floor((printArea.h - rh) / 2);

  const layers: sharp.OverlayOptions[] = [];

  if (realism.shadowOpacity > 0) {
    const shadowLayer = await sharp(resizedPrint)
      .blur(realism.shadowBlur || 14)
      .modulate({ brightness: 0 })
      .ensureAlpha(realism.shadowOpacity)
      .toBuffer();
    layers.push({ input: shadowLayer, left: offsetX + 4, top: offsetY + 4 });
  }

  layers.push({ input: resizedPrint, left: offsetX, top: offsetY });

  let result = sharp(baseImageBuffer)
    .resize(output.width, output.height)
    .composite(layers);

  if (output.format === "jpg") {
    result = result.jpeg({ quality: output.quality });
  } else {
    result = result.png({ quality: output.quality });
  }

  return result.toBuffer();
}

async function main() {
  // Find all mockup assets
  const mockupAssets = await db.asset.findMany({
    where: { type: "MOCKUP" },
    include: {
      design: true,
      mockupTemplate: true,
    },
  });

  console.log(
    `Found ${mockupAssets.length} existing mockup assets to re-render.\n`,
  );

  if (mockupAssets.length === 0) {
    console.log(
      "No existing mockups to re-render. Approve some designs first, then the pipeline will render with the new templates.",
    );
    await db.$disconnect();
    return;
  }

  let success = 0;
  let failed = 0;

  for (const asset of mockupAssets) {
    const template = asset.mockupTemplate;
    const design = asset.design;

    if (!template || !design || !design.printFileUrl) {
      console.log(
        `  ⏭️  Skipping asset ${asset.id} — missing template or design`,
      );
      failed++;
      continue;
    }

    try {
      console.log(
        `  🔄 Re-rendering: ${template.name} for design ${design.id.slice(0, 8)}...`,
      );

      // Fetch the new base template image and the design's print file
      const [baseResp, printResp] = await Promise.all([
        fetch(template.baseImageUrl),
        fetch(design.printFileUrl),
      ]);

      if (!baseResp.ok) {
        throw new Error(
          `Failed to fetch base image: ${baseResp.status} ${template.baseImageUrl}`,
        );
      }
      if (!printResp.ok) {
        throw new Error(
          `Failed to fetch print file: ${printResp.status} ${design.printFileUrl}`,
        );
      }

      const baseBuffer = Buffer.from(await baseResp.arrayBuffer());
      const printBuffer = Buffer.from(await printResp.arrayBuffer());
      const config = template.configJson as unknown as MockupConfig;

      // Render mockup
      const mockupBuffer = await renderMockup(baseBuffer, printBuffer, config);

      // Upload to R2 (new key to avoid caching issues)
      const newKey = `designs/${design.id}/mockups/${template.productType.toLowerCase()}/${template.colorKey}/${uuidv4()}.jpg`;
      await s3.send(
        new PutObjectCommand({
          Bucket: BUCKET,
          Key: newKey,
          Body: mockupBuffer,
          ContentType: "image/jpeg",
        }),
      );

      const newUrl = `${PUBLIC_URL}/${newKey}`;

      // Update asset record
      await db.asset.update({
        where: { id: asset.id },
        data: {
          url: newUrl,
          r2Key: newKey,
          sizeBytes: mockupBuffer.length,
        },
      });

      console.log(`  ✅ Done: ${template.name} → ${newUrl.slice(0, 70)}...`);
      success++;
    } catch (err: any) {
      console.error(`  ❌ Failed: ${template.name} — ${err.message}`);
      failed++;
    }
  }

  console.log(
    `\n🎉 Re-render complete: ${success} success, ${failed} failed out of ${mockupAssets.length} total`,
  );
  await db.$disconnect();
}

main().catch((err) => {
  console.error("❌ Fatal error:", err);
  db.$disconnect();
  process.exit(1);
});
