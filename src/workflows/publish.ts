import { inngest } from "./inngest.client";
import prisma from "@/lib/prisma";
import { buildListingContent } from "@/lib/generation/listing-builder";
import { createListing, uploadListingImage } from "@/lib/etsy/client";
import {
  createProduct as createPrintifyProduct,
  uploadImage as uploadPrintifyImage,
  publishProduct,
} from "@/lib/printify/client";

/**
 * BUILD_LISTING_DRAFT
 * Generates listing content from a rendered design.
 */
export const buildListingDraftWorkflow = inngest.createFunction(
  {
    id: "build-listing-draft",
    retries: 3,
  },
  { event: "pod/mockups.rendered" },
  async ({ event, step }) => {
    const { designId } = event.data;

    // Step 1: Load design + concept
    const design = await step.run("load-design", async () => {
      return prisma.design.findUniqueOrThrow({
        where: { id: designId },
        include: {
          concept: true,
        },
      });
    });

    // Step 2: Build listing content
    const listing = await step.run("build-listing", async () => {
      if (!design.concept) {
        throw new Error(`Design ${design.id} has no associated concept`);
      }
      return buildListingContent(
        design.quote || design.name,
        design.productType,
        design.concept.seoKeywords
      );
    });

    // Step 3: Store listing draft
    const draft = await step.run("store-draft", async () => {
      return prisma.listingDraft.create({
        data: {
          designId,
          title: listing.title,
          description: listing.description,
          tags: listing.tags,
          price: listing.price,
          hookText: listing.hookText,
          productDetails: listing.productDetails,
          careInstructions: listing.careInstructions,
          shippingInfo: listing.shippingInfo,
        },
      });
    });

    // Step 4: Audit log
    await step.run("audit-log", async () => {
      await prisma.auditLog.create({
        data: {
          action: "BUILD_LISTING_DRAFT",
          entity: "ListingDraft",
          entityId: draft.id,
          details: { designId, title: listing.title },
        },
      });
    });

    return { draftId: draft.id };
  }
);

/**
 * PUBLISH_LISTING
 * Pushes approved listing to Printify and/or Etsy.
 */
export const publishListingWorkflow = inngest.createFunction(
  {
    id: "publish-listing",
    retries: 3,
  },
  { event: "pod/listing.publish" },
  async ({ event, step }) => {
    const { draftId } = event.data;

    // Step 1: Load draft and validate
    const draft = await step.run("load-draft", async () => {
      const d = await prisma.listingDraft.findUniqueOrThrow({
        where: { id: draftId },
        include: {
          design: {
            include: {
              assets: {
                where: { type: "MOCKUP" },
                take: 10,
              },
            },
          },
        },
      });

      if (!d.isApproved) {
        throw new Error("Listing draft must be approved before publishing");
      }

      return d;
    });

    // Step 2: Create Printify publish job
    const printifyJob = await step.run("create-printify-job", async () => {
      return prisma.publishJob.create({
        data: {
          designId: draft.designId,
          listingDraftId: draftId,
          status: "IN_PROGRESS",
          platform: "PRINTIFY",
          startedAt: new Date(),
          logs: [{ timestamp: new Date().toISOString(), message: "Started Printify publish" }],
        },
      });
    });

    // Step 3: Upload to Printify
    const printifyProductId = await step.run("push-to-printify", async () => {
      try {
        // Upload print file
        const printImage = await uploadPrintifyImage(
          `${draft.design.name}.png`,
          draft.design.printFileUrl!
        );

        // Create product
        const product = await createPrintifyProduct({
          title: draft.title,
          description: draft.description,
          blueprintId: 6, // Bella Canvas 3001 (default T-shirt)
          printProviderId: 99, // Example provider
          variants: [
            { id: 1, price: Math.round(draft.price * 100), is_enabled: true },
          ],
          printAreas: [
            {
              variant_ids: [1],
              placeholders: [
                {
                  position: "front",
                  images: [
                    {
                      id: printImage.id,
                      x: 0.5,
                      y: 0.5,
                      scale: 1,
                      angle: 0,
                    },
                  ],
                },
              ],
            },
          ],
        });

        // Update publish job
        await prisma.publishJob.update({
          where: { id: printifyJob.id },
          data: {
            printifyProductId: product.id,
            status: "SUCCESS",
            completedAt: new Date(),
            logs: {
              push: {
                timestamp: new Date().toISOString(),
                message: `Printify product created: ${product.id}`,
              },
            },
          },
        });

        return product.id;
      } catch (error) {
        await prisma.publishJob.update({
          where: { id: printifyJob.id },
          data: {
            status: "FAILED",
            lastError: String(error),
            attempts: { increment: 1 },
            logs: {
              push: {
                timestamp: new Date().toISOString(),
                message: `Printify error: ${error}`,
              },
            },
          },
        });
        throw error;
      }
    });

    // Step 4: Check for Etsy connection
    const etsyConnection = await step.run("check-etsy", async () => {
      return prisma.connection.findUnique({
        where: { type: "ETSY" },
      });
    });

    if (etsyConnection?.isActive) {
      // Step 5: Create Etsy listing
      const etsyJob = await step.run("create-etsy-job", async () => {
        return prisma.publishJob.create({
          data: {
            designId: draft.designId,
            listingDraftId: draftId,
            status: "IN_PROGRESS",
            platform: "ETSY",
            startedAt: new Date(),
            logs: [{ timestamp: new Date().toISOString(), message: "Started Etsy publish" }],
          },
        });
      });

      await step.run("push-to-etsy", async () => {
        try {
          const creds = etsyConnection.credentials as Record<string, string>;

          const listing = await createListing({
            title: draft.title,
            description: draft.description,
            tags: draft.tags,
            price: draft.price,
            shopId: creds.shopId || "",
          });

          // Upload mockup images
          const mockups = draft.design.assets;
          for (let i = 0; i < Math.min(mockups.length, 10); i++) {
            const mockupResponse = await fetch(mockups[i].url);
            const mockupBuffer = Buffer.from(
              await mockupResponse.arrayBuffer()
            );
            await uploadListingImage(
              creds.shopId || "",
              listing.listing_id,
              mockupBuffer,
              i + 1
            );
          }

          await prisma.publishJob.update({
            where: { id: etsyJob.id },
            data: {
              etsyListingId: String(listing.listing_id),
              status: "SUCCESS",
              completedAt: new Date(),
              logs: {
                push: {
                  timestamp: new Date().toISOString(),
                  message: `Etsy listing created: ${listing.listing_id}`,
                },
              },
            },
          });
        } catch (error) {
          await prisma.publishJob.update({
            where: { id: etsyJob.id },
            data: {
              status: "FAILED",
              lastError: String(error),
              attempts: { increment: 1 },
            },
          });
          throw error;
        }
      });
    }

    // Step 6: Final audit
    await step.run("audit-log", async () => {
      await prisma.auditLog.create({
        data: {
          action: "PUBLISH_LISTING",
          entity: "ListingDraft",
          entityId: draftId,
          details: {
            designId: draft.designId,
            printifyProductId,
            hasEtsy: etsyConnection?.isActive || false,
          },
        },
      });
    });

    return { success: true, printifyProductId };
  }
);
