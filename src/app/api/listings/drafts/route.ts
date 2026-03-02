import { NextRequest } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { success, error, serverError } from "@/lib/api-response";

const createDraftSchema = z.object({
  designId: z.string().min(1),
  title: z.string().min(1).max(140),
  description: z.string().min(1),
  tags: z.array(z.string()).min(1).max(13),
  price: z.number().positive(),
  hookText: z.string().optional(),
  productDetails: z.string().optional(),
  careInstructions: z.string().optional(),
  shippingInfo: z.string().optional(),
});

/**
 * POST /api/listings/drafts — Create a listing draft
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validation = createDraftSchema.safeParse(body);
    if (!validation.success) {
      return error(validation.error.issues[0].message);
    }

    const draft = await prisma.listingDraft.create({
      data: validation.data,
    });

    return success(draft, 201);
  } catch (err) {
    return serverError(err);
  }
}

/**
 * GET /api/listings/drafts — List all listing drafts
 */
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get("page") || "1");
    const limit = parseInt(url.searchParams.get("limit") || "20");
    const approved = url.searchParams.get("approved");

    const where = approved !== null ? { isApproved: approved === "true" } : {};

    const [drafts, total] = await Promise.all([
      prisma.listingDraft.findMany({
        where,
        include: {
          design: {
            select: {
              id: true,
              name: true,
              productType: true,
              printFileUrl: true,
            },
          },
          publishJobs: {
            select: {
              id: true,
              status: true,
              platform: true,
              attempts: true,
              maxAttempts: true,
              etsyListingId: true,
              printifyProductId: true,
              lastError: true,
              startedAt: true,
              completedAt: true,
              createdAt: true,
            },
          },
          _count: { select: { publishJobs: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.listingDraft.count({ where }),
    ]);

    return success({ drafts, total, page, limit });
  } catch (err) {
    return serverError(err);
  }
}
