import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { success, error, serverError } from "@/lib/api-response";

/**
 * POST /api/designs/[id]/reject — Reject a design
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const design = await prisma.design.findUnique({ where: { id } });
    if (!design) return error("Design not found", 404);
    if (design.status !== "PENDING_REVIEW") {
      return error("Design must be in PENDING_REVIEW status to reject");
    }

    const updated = await prisma.design.update({
      where: { id },
      data: {
        status: "REJECTED",
        rejectedAt: new Date(),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "REJECT_DESIGN",
        entity: "Design",
        entityId: id,
      },
    });

    return success(updated);
  } catch (err) {
    return serverError(err);
  }
}
