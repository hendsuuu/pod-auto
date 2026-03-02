import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { inngest } from "@/workflows/inngest.client";
import { success, error, serverError } from "@/lib/api-response";

/**
 * POST /api/listings/[id]/publish — Publish a listing
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const draft = await prisma.listingDraft.findUnique({
      where: { id },
    });

    if (!draft) return error("Listing draft not found", 404);

    if (!draft.isApproved) {
      // Auto-approve if publishing
      await prisma.listingDraft.update({
        where: { id },
        data: { isApproved: true, approvedAt: new Date() },
      });
    }

    // Trigger publish workflow
    await inngest.send({
      name: "pod/listing.publish",
      data: { draftId: id },
    });

    await prisma.auditLog.create({
      data: {
        action: "PUBLISH_LISTING",
        entity: "ListingDraft",
        entityId: id,
      },
    });

    return success({ message: "Publish job triggered", draftId: id });
  } catch (err) {
    return serverError(err);
  }
}
