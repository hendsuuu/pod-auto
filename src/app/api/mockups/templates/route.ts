import { NextRequest } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { success, error, serverError } from "@/lib/api-response";

const createTemplateSchema = z.object({
  name: z.string().min(1),
  productType: z.enum(["TSHIRT", "HOODIE", "CREWNECK", "STICKER", "MUG", "TOTE_BAG"]),
  colorKey: z.string().min(1),
  baseImageUrl: z.string().url(),
  r2Key: z.string().min(1),
  configJson: z.object({
    output: z.object({
      width: z.number().int().positive(),
      height: z.number().int().positive(),
      format: z.enum(["jpg", "png"]),
      quality: z.number().int().min(1).max(100),
    }),
    printArea: z.object({
      x: z.number().int().min(0),
      y: z.number().int().min(0),
      w: z.number().int().positive(),
      h: z.number().int().positive(),
    }),
    scaleMode: z.enum(["contain", "cover"]),
    anchor: z.enum(["center", "top", "bottom"]),
    realism: z.object({
      shadowOpacity: z.number().min(0).max(1),
      shadowBlur: z.number().int().min(0),
      noise: z.number().min(0).max(1),
    }),
  }),
});

/**
 * POST /api/mockups/templates — Create a mockup template
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validation = createTemplateSchema.safeParse(body);
    if (!validation.success) {
      return error(validation.error.issues.map(i => i.message).join(", "));
    }

    const template = await prisma.mockupTemplate.create({
      data: {
        ...validation.data,
        configJson: validation.data.configJson as unknown as Prisma.InputJsonValue,
      },
    });

    return success(template, 201);
  } catch (err) {
    return serverError(err);
  }
}

/**
 * GET /api/mockups/templates — List all templates
 */
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const productType = url.searchParams.get("productType");
    const activeOnly = url.searchParams.get("active") !== "false";

    const templates = await prisma.mockupTemplate.findMany({
      where: {
        ...(productType ? { productType: productType as never } : {}),
        ...(activeOnly ? { isActive: true } : {}),
      },
      orderBy: [{ productType: "asc" }, { colorKey: "asc" }],
    });

    return success(templates);
  } catch (err) {
    return serverError(err);
  }
}
