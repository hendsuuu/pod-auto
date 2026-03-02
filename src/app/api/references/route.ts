import { NextRequest } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { success, error, serverError } from "@/lib/api-response";
import { uploadReference } from "@/lib/storage/r2";
import { v4 as uuidv4 } from "uuid";

const createReferenceSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().optional(),
});

/**
 * POST /api/references — Upload a new reference image
 */
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const name = formData.get("name") as string;
    const description = formData.get("description") as string | null;

    const validation = createReferenceSchema.safeParse({ name, description });
    if (!validation.success) {
      return error(validation.error.issues[0].message);
    }

    if (!file) {
      return error("File is required");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = file.name.split(".").pop() || "jpg";
    const referenceId = uuidv4().split("-")[0];

    // Upload to R2
    const { url, key } = await uploadReference(referenceId, buffer, ext);

    // Create reference record
    const reference = await prisma.reference.create({
      data: {
        name: validation.data.name,
        description: validation.data.description || null,
        imageUrl: url,
        r2Key: key,
        styleKit: {
          create: {
            keywords: [],
          },
        },
      },
      include: { styleKit: true },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: "CREATE_REFERENCE",
        entity: "Reference",
        entityId: reference.id,
      },
    });

    return success(reference, 201);
  } catch (err) {
    return serverError(err);
  }
}

/**
 * GET /api/references — List all references
 */
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get("page") || "1");
    const limit = parseInt(url.searchParams.get("limit") || "20");

    const [references, total] = await Promise.all([
      prisma.reference.findMany({
        include: { styleKit: true, _count: { select: { concepts: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.reference.count(),
    ]);

    return success({ references, total, page, limit });
  } catch (err) {
    return serverError(err);
  }
}
