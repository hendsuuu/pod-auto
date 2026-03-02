import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { deleteFile } from "@/lib/storage/r2";
import { success, error, serverError } from "@/lib/api-response";

/**
 * GET /api/designs/[id] — Get a single design with assets
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const design = await prisma.design.findUnique({
      where: { id },
      include: {
        concept: { select: { id: true, seoKeywords: true } },
        assets: true,
        listingDrafts: true,
        _count: {
          select: { assets: true, listingDrafts: true, publishJobs: true },
        },
      },
    });
    if (!design) return error("Design not found", 404);
    return success(design);
  } catch (err) {
    return serverError(err);
  }
}

/**
 * DELETE /api/designs/[id] — Delete a design and all related data
 * Removes: assets (from R2 + DB), listing drafts, publish jobs, audit logs
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const design = await prisma.design.findUnique({
      where: { id },
      include: { assets: true },
    });
    if (!design) return error("Design not found", 404);

    // 1) Delete assets from R2
    const r2Deletions = design.assets
      .filter((a) => a.r2Key)
      .map((a) => deleteFile(a.r2Key).catch(() => null));
    await Promise.all(r2Deletions);

    // 2) Also delete the print file from R2 if it exists
    if (design.r2Key) {
      await deleteFile(design.r2Key).catch(() => null);
    }

    // 3) Delete from database (cascading will handle listingDrafts, publishJobs via onDelete: Cascade)
    //    Assets have onDelete: SetNull so we delete them explicitly first
    await prisma.asset.deleteMany({ where: { designId: id } });
    await prisma.design.delete({ where: { id } });

    // 4) Audit log
    await prisma.auditLog.create({
      data: {
        action: "DELETE_DESIGN",
        entity: "Design",
        entityId: id,
        details: {
          name: design.name,
          productType: design.productType,
          assetsDeleted: design.assets.length,
        },
      },
    });

    return success({ deleted: true, id, assetsRemoved: design.assets.length });
  } catch (err) {
    return serverError(err);
  }
}
