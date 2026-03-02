import { readFileSync } from "fs";
import { resolve } from "path";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";

const envContent = readFileSync(resolve(".env"), "utf-8");
for (const line of envContent.split("\n")) {
  const t = line.trim();
  if (!t || t.startsWith("#")) continue;
  const eq = t.indexOf("=");
  if (eq === -1) continue;
  const k = t.slice(0, eq).trim();
  const v = t.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
  if (k && !process.env[k]) process.env[k] = v;
}

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL });
const db = new PrismaClient({ adapter });
const templates = await db.mockupTemplate.findMany({
  select: { name: true, productType: true, colorKey: true, baseImageUrl: true, isActive: true },
});
const allR2 = templates.every(t => t.baseImageUrl.includes("r2.dev"));
templates.forEach(t => {
  const ok = t.baseImageUrl.includes("r2.dev");
  console.log(`${ok ? "✅" : "❌"} ${t.name}: ${t.baseImageUrl.slice(0,80)}`);
});
console.log(`\nTotal: ${templates.length} templates`);
console.log(allR2 ? "✅ ALL using R2" : "⚠️ Some still using placeholders");
await db.$disconnect();
