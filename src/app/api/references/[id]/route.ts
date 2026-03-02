import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { success, error, serverError } from "@/lib/api-response";

/**
 * GET /api/references/[id] — Get a single reference
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const reference = await prisma.reference.findUnique({
      where: { id },
      include: {
        styleKit: true,
        concepts: {
          include: { _count: { select: { designs: true } } },
        },
        assets: true,
      },
    });

    if (!reference) {
      return error("Reference not found", 404);
    }

    return success(reference);
  } catch (err) {
    return serverError(err);
  }
}
