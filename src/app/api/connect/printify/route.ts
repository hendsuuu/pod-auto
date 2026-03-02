import { NextRequest } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { success, error, serverError } from "@/lib/api-response";
import { Prisma } from "@prisma/client";

const printifySchema = z.object({
  apiKey: z.string().min(1),
  shopId: z.string().min(1),
});

/**
 * POST /api/connect/printify — Save Printify API key
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validation = printifySchema.safeParse(body);
    if (!validation.success) {
      return error(validation.error.issues[0].message);
    }

    // Verify the API key works
    const testResponse = await fetch("https://api.printify.com/v1/shops.json", {
      headers: { Authorization: `Bearer ${validation.data.apiKey}` },
    });

    if (!testResponse.ok) {
      return error("Invalid Printify API key");
    }

    const connection = await prisma.connection.upsert({
      where: { type: "PRINTIFY" },
      create: {
        type: "PRINTIFY",
        isActive: true,
        credentials: validation.data as unknown as Prisma.InputJsonValue,
        lastConnectedAt: new Date(),
      },
      update: {
        isActive: true,
        credentials: validation.data as unknown as Prisma.InputJsonValue,
        lastConnectedAt: new Date(),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CONNECT_PRINTIFY",
        entity: "Connection",
      },
    });

    return success({ id: connection.id, isActive: true });
  } catch (err) {
    return serverError(err);
  }
}
