/**
 * Generate realistic blank product mockup base images using Sharp/SVG
 * and upload them to R2, then update the database.
 *
 * Run: npx tsx scripts/generate-mockup-bases.mts
 */
import { readFileSync, mkdirSync, writeFileSync } from "fs";
import { resolve, join } from "path";
import sharp from "sharp";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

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

// ── SVG Mockup Generators ──────────────────────────────

function tshirtSvg(bgColor: string, shirtColor: string, label: string): string {
  return `<svg width="3000" height="3000" xmlns="http://www.w3.org/2000/svg">
  <rect width="3000" height="3000" fill="${bgColor}"/>

  <!-- Shadow -->
  <ellipse cx="1500" cy="2700" rx="700" ry="60" fill="rgba(0,0,0,0.08)"/>

  <!-- Body -->
  <path d="M900,800 L900,2500 Q900,2600 1000,2600 L2000,2600 Q2100,2600 2100,2500 L2100,800" 
        fill="${shirtColor}" stroke="rgba(0,0,0,0.1)" stroke-width="4"/>

  <!-- Left Sleeve -->
  <path d="M900,800 L550,1000 Q500,1020 520,1080 L700,1350 Q720,1380 760,1360 L900,1200" 
        fill="${shirtColor}" stroke="rgba(0,0,0,0.1)" stroke-width="4"/>

  <!-- Right Sleeve -->
  <path d="M2100,800 L2450,1000 Q2500,1020 2480,1080 L2300,1350 Q2280,1380 2240,1360 L2100,1200" 
        fill="${shirtColor}" stroke="rgba(0,0,0,0.1)" stroke-width="4"/>

  <!-- Collar -->
  <path d="M1200,750 Q1500,850 1800,750" fill="none" stroke="rgba(0,0,0,0.12)" stroke-width="6"/>
  <path d="M1150,740 Q1500,680 1850,740" fill="${bgColor}" stroke="${shirtColor}" stroke-width="3"/>

  <!-- Fabric texture lines -->
  <line x1="1100" y1="900" x2="1100" y2="2500" stroke="rgba(0,0,0,0.02)" stroke-width="2"/>
  <line x1="1300" y1="850" x2="1300" y2="2500" stroke="rgba(0,0,0,0.02)" stroke-width="2"/>
  <line x1="1500" y1="830" x2="1500" y2="2500" stroke="rgba(0,0,0,0.02)" stroke-width="2"/>
  <line x1="1700" y1="850" x2="1700" y2="2500" stroke="rgba(0,0,0,0.02)" stroke-width="2"/>
  <line x1="1900" y1="900" x2="1900" y2="2500" stroke="rgba(0,0,0,0.02)" stroke-width="2"/>

  <!-- Shoulder seams -->
  <line x1="900" y1="800" x2="1200" y2="750" stroke="rgba(0,0,0,0.06)" stroke-width="3"/>
  <line x1="2100" y1="800" x2="1800" y2="750" stroke="rgba(0,0,0,0.06)" stroke-width="3"/>

  <!-- Label -->
  <text x="1500" y="2850" text-anchor="middle" font-family="Arial" font-size="36" fill="rgba(0,0,0,0.2)">${label}</text>
</svg>`;
}

function hoodieSvg(
  bgColor: string,
  hoodieColor: string,
  label: string,
): string {
  return `<svg width="3000" height="3000" xmlns="http://www.w3.org/2000/svg">
  <rect width="3000" height="3000" fill="${bgColor}"/>

  <ellipse cx="1500" cy="2750" rx="750" ry="65" fill="rgba(0,0,0,0.08)"/>

  <!-- Body -->
  <path d="M850,900 L850,2550 Q850,2650 950,2650 L2050,2650 Q2150,2650 2150,2550 L2150,900" 
        fill="${hoodieColor}" stroke="rgba(0,0,0,0.1)" stroke-width="4"/>

  <!-- Hood -->
  <path d="M1050,800 Q1050,450 1500,400 Q1950,450 1950,800" 
        fill="${hoodieColor}" stroke="rgba(0,0,0,0.08)" stroke-width="4"/>
  <path d="M1050,800 Q1500,900 1950,800" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="3"/>

  <!-- Left Sleeve -->
  <path d="M850,900 L480,1100 Q440,1120 460,1200 L650,1550 Q680,1600 720,1570 L850,1300" 
        fill="${hoodieColor}" stroke="rgba(0,0,0,0.1)" stroke-width="4"/>

  <!-- Right Sleeve -->
  <path d="M2150,900 L2520,1100 Q2560,1120 2540,1200 L2350,1550 Q2320,1600 2280,1570 L2150,1300" 
        fill="${hoodieColor}" stroke="rgba(0,0,0,0.1)" stroke-width="4"/>

  <!-- Kangaroo pocket -->
  <path d="M1100,1900 L1100,2200 Q1100,2250 1150,2250 L1850,2250 Q1900,2250 1900,2200 L1900,1900" 
        fill="none" stroke="rgba(0,0,0,0.08)" stroke-width="4"/>

  <!-- Center zipper/drawstrings -->
  <line x1="1450" y1="850" x2="1450" y2="1100" stroke="rgba(0,0,0,0.06)" stroke-width="3"/>
  <line x1="1550" y1="850" x2="1550" y2="1100" stroke="rgba(0,0,0,0.06)" stroke-width="3"/>

  <!-- Ribbing at bottom -->
  <rect x="850" y="2550" width="1300" height="100" rx="8" fill="${hoodieColor}" stroke="rgba(0,0,0,0.06)" stroke-width="2"/>

  <text x="1500" y="2900" text-anchor="middle" font-family="Arial" font-size="36" fill="rgba(0,0,0,0.2)">${label}</text>
</svg>`;
}

function crewneckSvg(bgColor: string, color: string, label: string): string {
  return `<svg width="3000" height="3000" xmlns="http://www.w3.org/2000/svg">
  <rect width="3000" height="3000" fill="${bgColor}"/>

  <ellipse cx="1500" cy="2700" rx="700" ry="60" fill="rgba(0,0,0,0.08)"/>

  <!-- Body -->
  <path d="M880,850 L880,2500 Q880,2600 980,2600 L2020,2600 Q2120,2600 2120,2500 L2120,850" 
        fill="${color}" stroke="rgba(0,0,0,0.1)" stroke-width="4"/>

  <!-- Left Sleeve -->
  <path d="M880,850 L530,1050 Q490,1070 510,1140 L690,1400 Q710,1430 750,1410 L880,1250" 
        fill="${color}" stroke="rgba(0,0,0,0.1)" stroke-width="4"/>

  <!-- Right Sleeve -->
  <path d="M2120,850 L2470,1050 Q2510,1070 2490,1140 L2310,1400 Q2290,1430 2250,1410 L2120,1250" 
        fill="${color}" stroke="rgba(0,0,0,0.1)" stroke-width="4"/>

  <!-- Crew neck circle -->
  <ellipse cx="1500" cy="800" rx="250" ry="80" fill="${bgColor}" stroke="${color}" stroke-width="6"/>
  <ellipse cx="1500" cy="800" rx="220" ry="65" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="3"/>

  <!-- Ribbing -->
  <rect x="880" y="2500" width="1240" height="100" rx="8" fill="${color}" stroke="rgba(0,0,0,0.06)" stroke-width="2"/>

  <text x="1500" y="2850" text-anchor="middle" font-family="Arial" font-size="36" fill="rgba(0,0,0,0.2)">${label}</text>
</svg>`;
}

function mugSvg(bgColor: string, label: string): string {
  return `<svg width="3000" height="3000" xmlns="http://www.w3.org/2000/svg">
  <rect width="3000" height="3000" fill="${bgColor}"/>

  <!-- Shadow -->
  <ellipse cx="1400" cy="2300" rx="700" ry="80" fill="rgba(0,0,0,0.06)"/>

  <!-- Mug body -->
  <rect x="700" y="900" width="1400" height="1300" rx="30" fill="#FFFFFF" stroke="rgba(0,0,0,0.12)" stroke-width="5"/>

  <!-- Mug bottom curve -->
  <ellipse cx="1400" cy="2200" rx="700" ry="50" fill="#F0F0F0" stroke="rgba(0,0,0,0.08)" stroke-width="3"/>

  <!-- Mug top rim -->
  <ellipse cx="1400" cy="900" rx="700" ry="50" fill="#FAFAFA" stroke="rgba(0,0,0,0.1)" stroke-width="4"/>
  <ellipse cx="1400" cy="900" rx="660" ry="40" fill="#F5F5F5" stroke="rgba(0,0,0,0.05)" stroke-width="2"/>

  <!-- Handle -->
  <path d="M2100,1200 Q2500,1200 2500,1550 Q2500,1900 2100,1900" 
        fill="none" stroke="rgba(0,0,0,0.12)" stroke-width="60" stroke-linecap="round"/>
  <path d="M2100,1200 Q2500,1200 2500,1550 Q2500,1900 2100,1900" 
        fill="none" stroke="#FFFFFF" stroke-width="40" stroke-linecap="round"/>

  <text x="1500" y="2600" text-anchor="middle" font-family="Arial" font-size="36" fill="rgba(0,0,0,0.2)">${label}</text>
</svg>`;
}

function stickerSvg(bgColor: string): string {
  return `<svg width="3000" height="3000" xmlns="http://www.w3.org/2000/svg">
  <rect width="3000" height="3000" fill="${bgColor}"/>

  <!-- Sticker backing -->
  <rect x="400" y="400" width="2200" height="2200" rx="80" fill="#FFFFFF" 
        stroke="rgba(0,0,0,0.1)" stroke-width="4" filter="url(#shadow)"/>

  <!-- Shadow filter -->
  <defs>
    <filter id="shadow" x="-10%" y="-10%" width="130%" height="130%">
      <feDropShadow dx="6" dy="8" stdDeviation="12" flood-opacity="0.08"/>
    </filter>
  </defs>

  <!-- Die-cut border hint -->
  <rect x="450" y="450" width="2100" height="2100" rx="60" fill="none" 
        stroke="rgba(0,0,0,0.04)" stroke-width="2" stroke-dasharray="20,10"/>
</svg>`;
}

function toteBagSvg(bgColor: string, bagColor: string, label: string): string {
  return `<svg width="3000" height="3000" xmlns="http://www.w3.org/2000/svg">
  <rect width="3000" height="3000" fill="${bgColor}"/>

  <!-- Shadow -->
  <ellipse cx="1500" cy="2650" rx="600" ry="50" fill="rgba(0,0,0,0.06)"/>

  <!-- Bag body -->
  <path d="M700,800 L650,2500 Q640,2600 750,2600 L2250,2600 Q2360,2600 2350,2500 L2300,800" 
        fill="${bagColor}" stroke="rgba(0,0,0,0.1)" stroke-width="4"/>

  <!-- Handles -->
  <path d="M1000,800 Q1000,400 1250,400" fill="none" stroke="${bagColor}" stroke-width="40" stroke-linecap="round"/>
  <path d="M1000,800 Q1000,400 1250,400" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="44" stroke-linecap="round"/>
  <path d="M2000,800 Q2000,400 1750,400" fill="none" stroke="${bagColor}" stroke-width="40" stroke-linecap="round"/>
  <path d="M2000,800 Q2000,400 1750,400" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="44" stroke-linecap="round"/>

  <!-- Fabric texture -->
  <line x1="900" y1="900" x2="870" y2="2500" stroke="rgba(0,0,0,0.015)" stroke-width="2"/>
  <line x1="1200" y1="850" x2="1180" y2="2500" stroke="rgba(0,0,0,0.015)" stroke-width="2"/>
  <line x1="1500" y1="830" x2="1500" y2="2500" stroke="rgba(0,0,0,0.015)" stroke-width="2"/>
  <line x1="1800" y1="850" x2="1820" y2="2500" stroke="rgba(0,0,0,0.015)" stroke-width="2"/>
  <line x1="2100" y1="900" x2="2130" y2="2500" stroke="rgba(0,0,0,0.015)" stroke-width="2"/>

  <!-- Bottom seam -->
  <line x1="750" y1="2520" x2="2250" y2="2520" stroke="rgba(0,0,0,0.06)" stroke-width="3"/>

  <text x="1500" y="2850" text-anchor="middle" font-family="Arial" font-size="36" fill="rgba(0,0,0,0.2)">${label}</text>
</svg>`;
}

// ── Templates Config ───────────────────────────────────

interface TemplateGen {
  productType: string;
  colorKey: string;
  name: string;
  svgFn: () => string;
  printArea: { x: number; y: number; w: number; h: number };
}

const TEMPLATES: TemplateGen[] = [
  {
    productType: "TSHIRT",
    colorKey: "white",
    name: "T-Shirt White",
    svgFn: () => tshirtSvg("#F2F2F2", "#FFFFFF", "Bella Canvas 3001"),
    printArea: { x: 1000, y: 950, w: 1000, h: 1200 },
  },
  {
    productType: "TSHIRT",
    colorKey: "black",
    name: "T-Shirt Black",
    svgFn: () => tshirtSvg("#2A2A2A", "#111111", "Bella Canvas 3001"),
    printArea: { x: 1000, y: 950, w: 1000, h: 1200 },
  },
  {
    productType: "TSHIRT",
    colorKey: "sand",
    name: "T-Shirt Sand",
    svgFn: () => tshirtSvg("#E8E0D0", "#C2B280", "Bella Canvas 3001"),
    printArea: { x: 1000, y: 950, w: 1000, h: 1200 },
  },
  {
    productType: "HOODIE",
    colorKey: "black",
    name: "Hoodie Black",
    svgFn: () => hoodieSvg("#2A2A2A", "#111111", "Gildan 18500"),
    printArea: { x: 950, y: 950, w: 1100, h: 1200 },
  },
  {
    productType: "HOODIE",
    colorKey: "gray",
    name: "Hoodie Gray",
    svgFn: () => hoodieSvg("#D0D0D0", "#808080", "Gildan 18500"),
    printArea: { x: 950, y: 950, w: 1100, h: 1200 },
  },
  {
    productType: "CREWNECK",
    colorKey: "sand",
    name: "Crewneck Sand",
    svgFn: () => crewneckSvg("#E8E0D0", "#C2B280", "Gildan 18000"),
    printArea: { x: 980, y: 920, w: 1040, h: 1200 },
  },
  {
    productType: "CREWNECK",
    colorKey: "ash",
    name: "Crewneck Ash",
    svgFn: () => crewneckSvg("#D8D8D8", "#B2BEB5", "Gildan 18000"),
    printArea: { x: 980, y: 920, w: 1040, h: 1200 },
  },
  {
    productType: "STICKER",
    colorKey: "default",
    name: "Sticker",
    svgFn: () => stickerSvg("#F5F5F5"),
    printArea: { x: 500, y: 500, w: 2000, h: 2000 },
  },
  {
    productType: "MUG",
    colorKey: "white",
    name: "Mug",
    svgFn: () => mugSvg("#F0F0F0", "11oz Ceramic"),
    printArea: { x: 750, y: 1000, w: 1300, h: 1050 },
  },
  {
    productType: "TOTE_BAG",
    colorKey: "natural",
    name: "Tote Bag",
    svgFn: () => toteBagSvg("#EEEBE0", "#F5F5DC", "Canvas Tote"),
    printArea: { x: 850, y: 900, w: 1300, h: 1400 },
  },
];

// ── Main ───────────────────────────────────────────────

async function main() {
  const outDir = resolve("scripts/mockup-bases");
  mkdirSync(outDir, { recursive: true });

  console.log("🎨 Generating mockup base images...\n");

  for (const tmpl of TEMPLATES) {
    const svgStr = tmpl.svgFn();
    const svgBuf = Buffer.from(svgStr);

    // Render SVG to high-quality JPG
    const jpgBuf = await sharp(svgBuf)
      .resize(3000, 3000)
      .jpeg({ quality: 92 })
      .toBuffer();

    // Save locally for reference
    const filename = `${tmpl.productType.toLowerCase()}-${tmpl.colorKey}.jpg`;
    writeFileSync(join(outDir, filename), jpgBuf);
    console.log(
      `  ✅ Generated ${filename} (${(jpgBuf.length / 1024).toFixed(0)} KB)`,
    );

    // Upload to R2
    const r2Key = `templates/${filename}`;
    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: r2Key,
        Body: jpgBuf,
        ContentType: "image/jpeg",
      }),
    );
    console.log(`  ☁️  Uploaded to R2: ${r2Key}`);

    const publicUrl = `${PUBLIC_URL}/${r2Key}`;

    // Update database
    await db.mockupTemplate.update({
      where: {
        productType_colorKey: {
          productType: tmpl.productType as any,
          colorKey: tmpl.colorKey,
        },
      },
      data: {
        baseImageUrl: publicUrl,
        r2Key,
        configJson: {
          output: { width: 3000, height: 3000, format: "jpg", quality: 90 },
          printArea: tmpl.printArea,
          scaleMode: "contain",
          anchor: "center",
          realism: { shadowOpacity: 0.15, shadowBlur: 12, noise: 0.02 },
        },
      },
    });
    console.log(`  📦 Updated DB: ${tmpl.name} → ${publicUrl}\n`);
  }

  console.log(
    "🎉 All mockup base images generated, uploaded to R2, and database updated!",
  );
  await db.$disconnect();
}

main().catch((err) => {
  console.error("❌ Error:", err);
  db.$disconnect();
  process.exit(1);
});
