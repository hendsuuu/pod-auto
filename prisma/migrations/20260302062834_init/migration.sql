-- CreateEnum
CREATE TYPE "AssetType" AS ENUM ('REFERENCE', 'PRINT_FILE', 'MOCKUP', 'STYLE_KIT');

-- CreateEnum
CREATE TYPE "DesignStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PublishStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'SUCCESS', 'FAILED', 'RETRYING');

-- CreateEnum
CREATE TYPE "ConnectionType" AS ENUM ('ETSY', 'PRINTIFY');

-- CreateEnum
CREATE TYPE "ProductType" AS ENUM ('TSHIRT', 'HOODIE', 'CREWNECK', 'STICKER', 'MUG', 'TOTE_BAG');

-- CreateEnum
CREATE TYPE "LayoutPreset" AS ENUM ('TEXT_TOP_MASCOT_CENTER', 'MASCOT_CENTER_TEXT_BOTTOM', 'BADGE_CIRCLE', 'MINIMAL_TYPOGRAPHY');

-- CreateTable
CREATE TABLE "references" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT NOT NULL,
    "r2Key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "references_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "style_kits" (
    "id" TEXT NOT NULL,
    "referenceId" TEXT NOT NULL,
    "primaryColor" TEXT,
    "secondaryColor" TEXT,
    "fontFamily" TEXT,
    "fontWeight" TEXT,
    "mood" TEXT,
    "style" TEXT,
    "keywords" TEXT[],
    "additionalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "style_kits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "concepts" (
    "id" TEXT NOT NULL,
    "referenceId" TEXT NOT NULL,
    "quotes" TEXT[],
    "visualPrompts" TEXT[],
    "seoKeywords" TEXT[],
    "layoutPreset" "LayoutPreset" NOT NULL DEFAULT 'TEXT_TOP_MASCOT_CENTER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "concepts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "designs" (
    "id" TEXT NOT NULL,
    "conceptId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "DesignStatus" NOT NULL DEFAULT 'DRAFT',
    "printFileUrl" TEXT,
    "r2Key" TEXT,
    "width" INTEGER NOT NULL DEFAULT 4500,
    "height" INTEGER NOT NULL DEFAULT 5400,
    "productType" "ProductType" NOT NULL DEFAULT 'TSHIRT',
    "quote" TEXT,
    "fontFamily" TEXT,
    "fontSize" INTEGER,
    "layoutPreset" "LayoutPreset",
    "approvedAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "designs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assets" (
    "id" TEXT NOT NULL,
    "type" "AssetType" NOT NULL,
    "url" TEXT NOT NULL,
    "r2Key" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL DEFAULT 'image/png',
    "sizeBytes" INTEGER,
    "metadata" JSONB,
    "referenceId" TEXT,
    "designId" TEXT,
    "mockupTemplateId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mockup_templates" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "productType" "ProductType" NOT NULL,
    "colorKey" TEXT NOT NULL,
    "baseImageUrl" TEXT NOT NULL,
    "r2Key" TEXT NOT NULL,
    "configJson" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mockup_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listing_drafts" (
    "id" TEXT NOT NULL,
    "designId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "tags" TEXT[],
    "price" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "hookText" TEXT,
    "productDetails" TEXT,
    "careInstructions" TEXT,
    "shippingInfo" TEXT,
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "listing_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "connections" (
    "id" TEXT NOT NULL,
    "type" "ConnectionType" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "credentials" JSONB,
    "lastConnectedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publish_jobs" (
    "id" TEXT NOT NULL,
    "designId" TEXT NOT NULL,
    "listingDraftId" TEXT NOT NULL,
    "status" "PublishStatus" NOT NULL DEFAULT 'PENDING',
    "platform" "ConnectionType" NOT NULL,
    "etsyListingId" TEXT,
    "printifyProductId" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "lastError" TEXT,
    "logs" JSONB[],
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "publish_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "references_createdAt_idx" ON "references"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "style_kits_referenceId_key" ON "style_kits"("referenceId");

-- CreateIndex
CREATE INDEX "concepts_referenceId_idx" ON "concepts"("referenceId");

-- CreateIndex
CREATE INDEX "designs_conceptId_idx" ON "designs"("conceptId");

-- CreateIndex
CREATE INDEX "designs_status_idx" ON "designs"("status");

-- CreateIndex
CREATE INDEX "designs_productType_idx" ON "designs"("productType");

-- CreateIndex
CREATE INDEX "assets_type_idx" ON "assets"("type");

-- CreateIndex
CREATE INDEX "assets_referenceId_idx" ON "assets"("referenceId");

-- CreateIndex
CREATE INDEX "assets_designId_idx" ON "assets"("designId");

-- CreateIndex
CREATE INDEX "mockup_templates_productType_idx" ON "mockup_templates"("productType");

-- CreateIndex
CREATE INDEX "mockup_templates_isActive_idx" ON "mockup_templates"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "mockup_templates_productType_colorKey_key" ON "mockup_templates"("productType", "colorKey");

-- CreateIndex
CREATE INDEX "listing_drafts_designId_idx" ON "listing_drafts"("designId");

-- CreateIndex
CREATE INDEX "listing_drafts_isApproved_idx" ON "listing_drafts"("isApproved");

-- CreateIndex
CREATE UNIQUE INDEX "connections_type_key" ON "connections"("type");

-- CreateIndex
CREATE INDEX "publish_jobs_designId_idx" ON "publish_jobs"("designId");

-- CreateIndex
CREATE INDEX "publish_jobs_listingDraftId_idx" ON "publish_jobs"("listingDraftId");

-- CreateIndex
CREATE INDEX "publish_jobs_status_idx" ON "publish_jobs"("status");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_entity_entityId_idx" ON "audit_logs"("entity", "entityId");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- AddForeignKey
ALTER TABLE "style_kits" ADD CONSTRAINT "style_kits_referenceId_fkey" FOREIGN KEY ("referenceId") REFERENCES "references"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concepts" ADD CONSTRAINT "concepts_referenceId_fkey" FOREIGN KEY ("referenceId") REFERENCES "references"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "designs" ADD CONSTRAINT "designs_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assets" ADD CONSTRAINT "assets_referenceId_fkey" FOREIGN KEY ("referenceId") REFERENCES "references"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assets" ADD CONSTRAINT "assets_designId_fkey" FOREIGN KEY ("designId") REFERENCES "designs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assets" ADD CONSTRAINT "assets_mockupTemplateId_fkey" FOREIGN KEY ("mockupTemplateId") REFERENCES "mockup_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_drafts" ADD CONSTRAINT "listing_drafts_designId_fkey" FOREIGN KEY ("designId") REFERENCES "designs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publish_jobs" ADD CONSTRAINT "publish_jobs_designId_fkey" FOREIGN KEY ("designId") REFERENCES "designs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publish_jobs" ADD CONSTRAINT "publish_jobs_listingDraftId_fkey" FOREIGN KEY ("listingDraftId") REFERENCES "listing_drafts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
