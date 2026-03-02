import { NextRequest } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { success, error, serverError } from "@/lib/api-response";

const updateStyleSchema = z.object({
  primaryColor: z.string().optional(),
  secondaryColor: z.string().optional(),
  fontFamily: z.string().optional(),
  fontWeight: z.string().optional(),
  mood: z.string().optional(),
  style: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  additionalNotes: z.string().optional(),
});

/**
 * PATCH /api/references/[id]/style — Update StyleKit
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const validation = updateStyleSchema.safeParse(body);
    if (!validation.success) {
      return error(validation.error.issues[0].message);
    }

    const reference = await prisma.reference.findUnique({
      where: { id },
      include: { styleKit: true },
    });

    if (!reference) {
      return error("Reference not found", 404);
    }

    const styleKit = await prisma.styleKit.upsert({
      where: { referenceId: id },
      update: validation.data,
      create: {
        referenceId: id,
        ...validation.data,
        keywords: validation.data.keywords || [],
      },
    });

    return success(styleKit);
  } catch (err) {
    return serverError(err);
  }
}
