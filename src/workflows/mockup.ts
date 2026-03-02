import { inngest } from "./inngest.client";
import prisma from "@/lib/prisma";
import { renderMockup, MockupConfig } from "@/lib/render/mockup-renderer";
import { uploadMockup } from "@/lib/storage/r2";

/**
 * RENDER_MOCKUPS
 * Renders mockup images for an approved design across all active templates.
 */
export const renderMockupsWorkflow = inngest.createFunction(
  {
    id: "render-mockups",
    retries: 3,
    concurrency: {
      limit: 2, // Limit concurrent renders to avoid memory issues
    },
  },
  { event: "pod/design.approved" },
  async ({ event, step }) => {
    const { designId } = event.data;

    // Step 1: Load design and templates
    const design = await step.run("load-design", async () => {
      return prisma.design.findUniqueOrThrow({
        where: { id: designId },
      });
    });

    const templates = await step.run("load-templates", async () => {
      return prisma.mockupTemplate.findMany({
        where: {
          productType: design.productType,
          isActive: true,
        },
      });
    });

    if (!design.printFileUrl) {
      throw new Error(`Design ${designId} has no print file`);
    }

    // Step 2: Render each template
    const mockupIds: string[] = [];

    for (const template of templates) {
      const mockupId = await step.run(
        `render-${template.productType}-${template.colorKey}`,
        async () => {
          // Download base template and print file
          const [baseResponse, printResponse] = await Promise.all([
            fetch(template.baseImageUrl),
            fetch(design.printFileUrl!),
          ]);

          const baseBuffer = Buffer.from(await baseResponse.arrayBuffer());
          const printBuffer = Buffer.from(await printResponse.arrayBuffer());

          const config = template.configJson as unknown as MockupConfig;

          // Render mockup
          const mockupBuffer = await renderMockup(
            baseBuffer,
            printBuffer,
            config
          );

          // Upload to R2
          const { url, key } = await uploadMockup(
            designId,
            template.productType.toLowerCase(),
            template.colorKey,
            mockupBuffer
          );

          // Create asset record
          const asset = await prisma.asset.create({
            data: {
              type: "MOCKUP",
              url,
              r2Key: key,
              mimeType: "image/jpeg",
              sizeBytes: mockupBuffer.length,
              designId,
              mockupTemplateId: template.id,
              metadata: {
                productType: template.productType,
                colorKey: template.colorKey,
              },
            },
          });

          return asset.id;
        }
      );

      mockupIds.push(mockupId);
    }

    // Step 3: Audit log
    await step.run("audit-log", async () => {
      await prisma.auditLog.create({
        data: {
          action: "RENDER_MOCKUPS",
          entity: "Design",
          entityId: designId,
          details: {
            templateCount: templates.length,
            mockupCount: mockupIds.length,
          },
        },
      });
    });

    // Step 4: Trigger listing draft building
    await step.sendEvent("trigger-listing", {
      name: "pod/mockups.rendered",
      data: { designId },
    });

    return { mockupIds };
  }
);
