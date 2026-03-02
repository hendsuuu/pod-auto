import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { success, error, serverError } from "@/lib/api-response";

/**
 * POST /api/listings/[id]/approve — Approve a listing draft
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const draft = await prisma.listingDraft.findUnique({ where: { id } });
    if (!draft) return error("Listing draft not found", 404);

    if (draft.isApproved) {
      return error("Draft is already approved");
    }

    const updated = await prisma.listingDraft.update({
      where: { id },
      data: {
        isApproved: true,
        approvedAt: new Date(),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "APPROVE_DRAFT",
        entity: "ListingDraft",
        entityId: id,
      },
    });

    return success(updated);
  } catch (err) {
    return serverError(err);
  }
}
