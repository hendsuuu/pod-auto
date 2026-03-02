import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { inngest } from "@/workflows/inngest.client";
import { deleteFile } from "@/lib/storage/r2";
import { success, error, serverError } from "@/lib/api-response";

/**
 * GET /api/designs — List all designs
 */
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get("page") || "1");
    const limit = parseInt(url.searchParams.get("limit") || "20");
    const status = url.searchParams.get("status");

    const where = status ? { status: status as never } : {};

    const [designs, total] = await Promise.all([
      prisma.design.findMany({
        where,
        include: {
          concept: { select: { id: true, seoKeywords: true } },
          assets: true,
          _count: { select: { assets: true, listingDrafts: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.design.count({ where }),
    ]);

    return success({ designs, total, page, limit });
  } catch (err) {
    return serverError(err);
  }
}

/**
 * DELETE /api/designs — Delete all designs (bulk)
 * Query params:
 *   ?status=REJECTED — delete only rejected designs
 *   ?confirm=true    — required safety flag
 */
export async function DELETE(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const confirm = url.searchParams.get("confirm");
    const statusFilter = url.searchParams.get("status");

    if (confirm !== "true") {
      return error("Add ?confirm=true to confirm bulk deletion", 400);
    }

    const where = statusFilter ? { status: statusFilter as never } : {};

    // 1) Find all designs matching filter with their assets
    const designs = await prisma.design.findMany({
      where,
      include: { assets: true },
    });

    if (designs.length === 0) {
      return success({ deleted: 0, assetsRemoved: 0 });
    }

    // 2) Delete all related R2 files
    const allR2Keys: string[] = [];
    for (const design of designs) {
      if (design.r2Key) allR2Keys.push(design.r2Key);
      for (const asset of design.assets) {
        if (asset.r2Key) allR2Keys.push(asset.r2Key);
      }
    }
    await Promise.all(
      allR2Keys.map((key) => deleteFile(key).catch(() => null)),
    );

    // 3) Delete all assets for these designs
    const designIds = designs.map((d) => d.id);
    await prisma.asset.deleteMany({ where: { designId: { in: designIds } } });

    // 4) Delete all designs (cascading handles listing drafts + publish jobs)
    const result = await prisma.design.deleteMany({ where });

    // 5) Audit log
    await prisma.auditLog.create({
      data: {
        action: "BULK_DELETE_DESIGNS",
        entity: "Design",
        details: {
          count: result.count,
          statusFilter: statusFilter || "ALL",
          assetsRemoved: allR2Keys.length,
        },
      },
    });

    return success({ deleted: result.count, assetsRemoved: allR2Keys.length });
  } catch (err) {
    return serverError(err);
  }
}
