import { inngest } from "./inngest.client";
import prisma from "@/lib/prisma";
import { generateConcepts } from "@/lib/generation/concept-generator";
import { composePrintFile } from "@/lib/render/design-composer";
import { uploadPrintFile } from "@/lib/storage/r2";

/**
 * Fetch an image buffer from a URL (R2 public or any HTTP URL).
 */
async function fetchImageBuffer(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (err) {
    console.error("Failed to fetch reference image:", url, err);
    return null;
  }
}

/**
 * GENERATE_CONCEPTS
 * Triggered after a reference is uploaded and StyleKit is ready.
 * Generates quotes, visual prompts, and SEO keywords.
 */
export const generateConceptsWorkflow = inngest.createFunction(
  {
    id: "generate-concepts",
    retries: 3,
  },
  { event: "pod/reference.uploaded" },
  async ({ event, step }) => {
    const { referenceId } = event.data;

    // Step 1: Load reference and style kit
    const reference = await step.run("load-reference", async () => {
      const ref = await prisma.reference.findUniqueOrThrow({
        where: { id: referenceId },
        include: { styleKit: true },
      });
      return ref;
    });

    // Step 2: Generate concepts
    const concepts = await step.run("generate-concepts", async () => {
      const styleKit = reference.styleKit;
      return generateConcepts(
        styleKit?.keywords || [],
        styleKit?.mood || "bold",
        styleKit?.style || "modern",
        40,
      );
    });

    // Step 3: Store concepts
    const concept = await step.run("store-concepts", async () => {
      return prisma.concept.create({
        data: {
          referenceId,
          quotes: concepts.quotes,
          visualPrompts: concepts.visualPrompts,
          seoKeywords: concepts.seoKeywords,
        },
      });
    });

    // Step 4: Log
    await step.run("audit-log", async () => {
      await prisma.auditLog.create({
        data: {
          action: "GENERATE_CONCEPTS",
          entity: "Concept",
          entityId: concept.id,
          details: {
            referenceId,
            quotesCount: concepts.quotes.length,
            promptsCount: concepts.visualPrompts.length,
          },
        },
      });
    });

    // Step 5: Trigger next step
    await step.sendEvent("trigger-compose", {
      name: "pod/concepts.generated",
      data: { conceptId: concept.id, referenceId },
    });

    return { conceptId: concept.id };
  },
);

/**
 * COMPOSE_PRINT_FILES
 * Renders print-ready PNG files from concepts.
 */
export const composePrintFilesWorkflow = inngest.createFunction(
  {
    id: "compose-print-files",
    retries: 3,
  },
  { event: "pod/concepts.generated" },
  async ({ event, step }) => {
    const { conceptId } = event.data;

    // Step 1: Load concept
    const concept = await step.run("load-concept", async () => {
      return prisma.concept.findUniqueOrThrow({
        where: { id: conceptId },
        include: { reference: { include: { styleKit: true } } },
      });
    });

    const productTypes = [
      "TSHIRT",
      "HOODIE",
      "CREWNECK",
      "STICKER",
      "MUG",
      "TOTE_BAG",
    ] as const;

    // Step 2: Fetch reference image buffer
    const referenceBuffer = await step.run(
      "fetch-reference-image",
      async () => {
        const imageUrl = concept.reference.imageUrl;
        if (!imageUrl) return null;
        const buf = await fetchImageBuffer(imageUrl);
        // Return as base64 so Inngest can serialize it between steps
        return buf ? buf.toString("base64") : null;
      },
    );

    // Step 3: Create designs for top quotes
    const topQuotes = concept.quotes.slice(0, 5);
    const designIds: string[] = [];

    for (const quote of topQuotes) {
      for (const productType of productTypes) {
        const design = await step.run(
          `compose-${productType}-${quote.substring(0, 20)}`,
          async () => {
            // Reconstruct the Buffer from base64
            const imgBuffer = referenceBuffer
              ? Buffer.from(referenceBuffer, "base64")
              : undefined;

            // Compose print file with reference image
            const buffer = await composePrintFile(
              {
                quote,
                layoutPreset: concept.layoutPreset,
                productType,
                fontFamily: concept.reference.styleKit?.fontFamily || undefined,
                primaryColor:
                  concept.reference.styleKit?.primaryColor || "#FFFFFF",
              },
              imgBuffer,
            );

            // Upload to R2
            const designRecord = await prisma.design.create({
              data: {
                conceptId,
                name: `${quote.substring(0, 50)} - ${productType}`,
                status: "PENDING_REVIEW",
                productType,
                quote,
                layoutPreset: concept.layoutPreset,
                width: productType === "STICKER" ? 5000 : 4500,
                height: productType === "STICKER" ? 5000 : 5400,
              },
            });

            const { url, key } = await uploadPrintFile(
              designRecord.id,
              productType.toLowerCase(),
              buffer,
            );

            await prisma.design.update({
              where: { id: designRecord.id },
              data: { printFileUrl: url, r2Key: key },
            });

            return designRecord.id;
          },
        );

        designIds.push(design);
      }
    }

    // Step 4: Audit log
    await step.run("audit-log", async () => {
      await prisma.auditLog.create({
        data: {
          action: "COMPOSE_PRINT_FILES",
          entity: "Design",
          details: { conceptId, designCount: designIds.length },
        },
      });
    });

    return { designIds };
  },
);
