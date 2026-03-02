import prisma from "@/lib/prisma";
import { success, serverError } from "@/lib/api-response";

/**
 * GET /api/connect/status — Get connection statuses
 */
export async function GET() {
  try {
    const connections = await prisma.connection.findMany({
      select: {
        type: true,
        isActive: true,
        lastConnectedAt: true,
        updatedAt: true,
      },
    });

    const status = {
      etsy: connections.find((c: { type: string }) => c.type === "ETSY") || {
        type: "ETSY" as const,
        isActive: false,
        lastConnectedAt: null,
      },
      printify: connections.find((c: { type: string }) => c.type === "PRINTIFY") || {
        type: "PRINTIFY" as const,
        isActive: false,
        lastConnectedAt: null,
      },
    };

    return success(status);
  } catch (err) {
    return serverError(err);
  }
}
