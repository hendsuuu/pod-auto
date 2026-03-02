import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { inngest } from "@/workflows/inngest.client";
import { success, error, serverError } from "@/lib/api-response";

/**
 * POST /api/references/[id]/run — Trigger the full pipeline for a reference
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const reference = await prisma.reference.findUnique({
      where: { id },
      include: { styleKit: true },
    });

    if (!reference) {
      return error("Reference not found", 404);
    }

    if (!reference.styleKit) {
      return error("StyleKit not configured. Please set style parameters first.");
    }

    // Trigger the pipeline
    await inngest.send({
      name: "pod/reference.uploaded",
      data: { referenceId: id },
    });

    await prisma.auditLog.create({
      data: {
        action: "RUN_PIPELINE",
        entity: "Reference",
        entityId: id,
      },
    });

    return success({ message: "Pipeline triggered", referenceId: id });
  } catch (err) {
    return serverError(err);
  }
}
