import prisma from "@/lib/prisma";
import { success, serverError } from "@/lib/api-response";

/**
 * GET /api/stats — Dashboard statistics
 */
export async function GET() {
  try {
    const [references, designs, mockups, published, drafts, pendingReview] =
      await Promise.all([
        prisma.reference.count(),
        prisma.design.count(),
        prisma.asset.count({ where: { type: "MOCKUP" } }),
        prisma.publishJob.count({ where: { status: "SUCCESS" } }),
        prisma.listingDraft.count(),
        prisma.design.count({ where: { status: "PENDING_REVIEW" } }),
      ]);

    return success({
      references,
      designs,
      mockups,
      published,
      drafts,
      pendingReview,
    });
  } catch (err) {
    return serverError(err);
  }
}
