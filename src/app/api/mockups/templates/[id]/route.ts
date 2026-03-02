import { NextRequest } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { deleteFile } from "@/lib/storage/r2";
import { success, error, serverError } from "@/lib/api-response";

const updateTemplateSchema = z.object({
  name: z.string().optional(),
  baseImageUrl: z.string().url().optional(),
  configJson: z.record(z.string(), z.unknown()).optional(),
  isActive: z.boolean().optional(),
});

/**
 * GET /api/mockups/templates/[id] — Get a single template
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const template = await prisma.mockupTemplate.findUnique({
      where: { id },
      include: { _count: { select: { assets: true } } },
    });
    if (!template) return error("Template not found", 404);
    return success(template);
  } catch (err) {
    return serverError(err);
  }
}

/**
 * PATCH /api/mockups/templates/[id] — Update a template
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const validation = updateTemplateSchema.safeParse(body);
    if (!validation.success) {
      return error(validation.error.issues[0].message);
    }

    const { configJson, ...restData } = validation.data;
    const template = await prisma.mockupTemplate.update({
      where: { id },
      data: {
        ...restData,
        ...(configJson !== undefined && {
          configJson: configJson as unknown as Prisma.InputJsonValue,
        }),
      },
    });

    return success(template);
  } catch (err) {
    return serverError(err);
  }
}

/**
 * DELETE /api/mockups/templates/[id] — Delete a template and its R2 base image
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const template = await prisma.mockupTemplate.findUnique({
      where: { id },
      include: { assets: true },
    });
    if (!template) return error("Template not found", 404);

    // 1) Delete related mockup assets from R2
    const r2Deletions = template.assets
      .filter((a) => a.r2Key)
      .map((a) => deleteFile(a.r2Key).catch(() => null));
    await Promise.all(r2Deletions);

    // 2) Delete the base template image from R2
    if (template.r2Key) {
      await deleteFile(template.r2Key).catch(() => null);
    }

    // 3) Clear mockupTemplateId on assets (onDelete: SetNull) then delete template
    await prisma.asset.deleteMany({ where: { mockupTemplateId: id } });
    await prisma.mockupTemplate.delete({ where: { id } });

    // 4) Audit log
    await prisma.auditLog.create({
      data: {
        action: "DELETE_TEMPLATE",
        entity: "MockupTemplate",
        entityId: id,
        details: {
          name: template.name,
          productType: template.productType,
          colorKey: template.colorKey,
          assetsRemoved: template.assets.length,
        },
      },
    });

    return success({
      deleted: true,
      id,
      assetsRemoved: template.assets.length,
    });
  } catch (err) {
    return serverError(err);
  }
}
