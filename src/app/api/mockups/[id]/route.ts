import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { deleteFile } from "@/lib/storage/r2";
import { success, error, serverError } from "@/lib/api-response";

/**
 * DELETE /api/mockups/[id] — Delete a single mockup asset
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const asset = await prisma.asset.findUnique({ where: { id } });
    if (!asset) return error("Mockup asset not found", 404);
    if (asset.type !== "MOCKUP") return error("Asset is not a mockup", 400);

    // Delete from R2
    if (asset.r2Key) {
      await deleteFile(asset.r2Key).catch(() => null);
    }

    // Delete from database
    await prisma.asset.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_MOCKUP",
        entity: "Asset",
        entityId: id,
        details: { designId: asset.designId, url: asset.url },
      },
    });

    return success({ deleted: true, id });
  } catch (err) {
    return serverError(err);
  }
}
