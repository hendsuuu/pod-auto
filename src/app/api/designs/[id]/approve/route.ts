import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { inngest } from "@/workflows/inngest.client";
import { success, error, serverError } from "@/lib/api-response";

/**
 * POST /api/designs/[id]/approve — Approve a design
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
      return error("Design must be in PENDING_REVIEW status to approve");
    }

    const updated = await prisma.design.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedAt: new Date(),
      },
    });

    // Trigger mockup rendering
    await inngest.send({
      name: "pod/design.approved",
      data: { designId: id },
    });

    await prisma.auditLog.create({
      data: {
        action: "APPROVE_DESIGN",
        entity: "Design",
        entityId: id,
      },
    });

    return success(updated);
  } catch (err) {
    return serverError(err);
  }
}
