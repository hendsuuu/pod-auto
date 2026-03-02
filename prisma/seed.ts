import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { readFileSync } from "node:fs";
import path from "node:path";

// Load .env manually since tsx doesn't auto-load it
const envPath = path.resolve(process.cwd(), ".env");
try {
  const envContent = readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const value = trimmed
      .slice(eqIdx + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (key && !process.env[key]) process.env[key] = value;
  }
  console.log("✅ Loaded .env from:", envPath);
} catch (e) {
  console.warn("⚠️  Could not load .env:", envPath, e);
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Check your .env file.");
}

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  // Seed default mockup templates
  // R2 base URL for mockup template images
  const R2_BASE =
    process.env.R2_PUBLIC_URL ||
    "https://pub-b67a372e63274d9ab24f1fc83de1808f.r2.dev";

  const templates = [
    {
      name: "T-Shirt White",
      productType: "TSHIRT" as const,
      colorKey: "white",
      baseImageUrl: `${R2_BASE}/templates/tshirt-white.jpg`,
      r2Key: "templates/tshirt-white.jpg",
      configJson: {
        output: { width: 3000, height: 3000, format: "jpg", quality: 90 },
        printArea: { x: 1000, y: 950, w: 1000, h: 1200 },
        scaleMode: "contain",
        anchor: "center",
        realism: { shadowOpacity: 0.15, shadowBlur: 12, noise: 0.02 },
      },
    },
    {
      name: "T-Shirt Black",
      productType: "TSHIRT" as const,
      colorKey: "black",
      baseImageUrl: `${R2_BASE}/templates/tshirt-black.jpg`,
      r2Key: "templates/tshirt-black.jpg",
      configJson: {
        output: { width: 3000, height: 3000, format: "jpg", quality: 90 },
        printArea: { x: 1000, y: 950, w: 1000, h: 1200 },
        scaleMode: "contain",
        anchor: "center",
        realism: { shadowOpacity: 0.15, shadowBlur: 12, noise: 0.02 },
      },
    },
    {
      name: "T-Shirt Sand",
      productType: "TSHIRT" as const,
      colorKey: "sand",
      baseImageUrl: `${R2_BASE}/templates/tshirt-sand.jpg`,
      r2Key: "templates/tshirt-sand.jpg",
      configJson: {
        output: { width: 3000, height: 3000, format: "jpg", quality: 90 },
        printArea: { x: 1000, y: 950, w: 1000, h: 1200 },
        scaleMode: "contain",
        anchor: "center",
        realism: { shadowOpacity: 0.15, shadowBlur: 12, noise: 0.02 },
      },
    },
    {
      name: "Hoodie Black",
      productType: "HOODIE" as const,
      colorKey: "black",
      baseImageUrl: `${R2_BASE}/templates/hoodie-black.jpg`,
      r2Key: "templates/hoodie-black.jpg",
      configJson: {
        output: { width: 3000, height: 3000, format: "jpg", quality: 90 },
        printArea: { x: 950, y: 950, w: 1100, h: 1200 },
        scaleMode: "contain",
        anchor: "center",
        realism: { shadowOpacity: 0.15, shadowBlur: 12, noise: 0.02 },
      },
    },
    {
      name: "Hoodie Gray",
      productType: "HOODIE" as const,
      colorKey: "gray",
      baseImageUrl: `${R2_BASE}/templates/hoodie-gray.jpg`,
      r2Key: "templates/hoodie-gray.jpg",
      configJson: {
        output: { width: 3000, height: 3000, format: "jpg", quality: 90 },
        printArea: { x: 950, y: 950, w: 1100, h: 1200 },
        scaleMode: "contain",
        anchor: "center",
        realism: { shadowOpacity: 0.15, shadowBlur: 12, noise: 0.02 },
      },
    },
    {
      name: "Crewneck Sand",
      productType: "CREWNECK" as const,
      colorKey: "sand",
      baseImageUrl: `${R2_BASE}/templates/crewneck-sand.jpg`,
      r2Key: "templates/crewneck-sand.jpg",
      configJson: {
        output: { width: 3000, height: 3000, format: "jpg", quality: 90 },
        printArea: { x: 980, y: 920, w: 1040, h: 1200 },
        scaleMode: "contain",
        anchor: "center",
        realism: { shadowOpacity: 0.15, shadowBlur: 12, noise: 0.02 },
      },
    },
    {
      name: "Crewneck Ash",
      productType: "CREWNECK" as const,
      colorKey: "ash",
      baseImageUrl: `${R2_BASE}/templates/crewneck-ash.jpg`,
      r2Key: "templates/crewneck-ash.jpg",
      configJson: {
        output: { width: 3000, height: 3000, format: "jpg", quality: 90 },
        printArea: { x: 980, y: 920, w: 1040, h: 1200 },
        scaleMode: "contain",
        anchor: "center",
        realism: { shadowOpacity: 0.15, shadowBlur: 12, noise: 0.02 },
      },
    },
    {
      name: "Sticker",
      productType: "STICKER" as const,
      colorKey: "default",
      baseImageUrl: `${R2_BASE}/templates/sticker-default.jpg`,
      r2Key: "templates/sticker-default.jpg",
      configJson: {
        output: { width: 3000, height: 3000, format: "png", quality: 100 },
        printArea: { x: 500, y: 500, w: 2000, h: 2000 },
        scaleMode: "contain",
        anchor: "center",
        realism: { shadowOpacity: 0.1, shadowBlur: 8, noise: 0 },
      },
    },
    {
      name: "Mug",
      productType: "MUG" as const,
      colorKey: "white",
      baseImageUrl: `${R2_BASE}/templates/mug-white.jpg`,
      r2Key: "templates/mug-white.jpg",
      configJson: {
        output: { width: 3000, height: 3000, format: "jpg", quality: 90 },
        printArea: { x: 750, y: 1000, w: 1300, h: 1050 },
        scaleMode: "contain",
        anchor: "center",
        realism: { shadowOpacity: 0.12, shadowBlur: 10, noise: 0.01 },
      },
    },
    {
      name: "Tote Bag",
      productType: "TOTE_BAG" as const,
      colorKey: "natural",
      baseImageUrl: `${R2_BASE}/templates/tote_bag-natural.jpg`,
      r2Key: "templates/tote_bag-natural.jpg",
      configJson: {
        output: { width: 3000, height: 3000, format: "jpg", quality: 90 },
        printArea: { x: 850, y: 900, w: 1300, h: 1400 },
        scaleMode: "contain",
        anchor: "center",
        realism: { shadowOpacity: 0.15, shadowBlur: 12, noise: 0.02 },
      },
    },
  ];

  for (const template of templates) {
    await prisma.mockupTemplate.upsert({
      where: {
        productType_colorKey: {
          productType: template.productType,
          colorKey: template.colorKey,
        },
      },
      update: template,
      create: template,
    });
  }

  console.log(`✅ Seeded ${templates.length} mockup templates`);

  // Seed connection placeholders
  await prisma.connection.upsert({
    where: { type: "ETSY" },
    update: {},
    create: { type: "ETSY", isActive: false },
  });

  await prisma.connection.upsert({
    where: { type: "PRINTIFY" },
    update: {},
    create: { type: "PRINTIFY", isActive: false },
  });

  console.log("✅ Seeded connection placeholders");
  console.log("🎉 Seed complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
