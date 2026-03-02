import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { renderMockupPreview, MockupConfig } from "@/lib/render/mockup-renderer";
import { success, error, serverError } from "@/lib/api-response";

/**
 * POST /api/mockups/templates/[id]/preview — Generate a preview render
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { printFileUrl } = body;

    if (!printFileUrl) {
      return error("printFileUrl is required");
    }

    const template = await prisma.mockupTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      return error("Template not found", 404);
    }

    // Fetch images
    const [baseResponse, printResponse] = await Promise.all([
      fetch(template.baseImageUrl),
      fetch(printFileUrl),
    ]);

    const baseBuffer = Buffer.from(await baseResponse.arrayBuffer());
    const printBuffer = Buffer.from(await printResponse.arrayBuffer());
    const config = template.configJson as unknown as MockupConfig;

    // Render preview
    const previewBuffer = await renderMockupPreview(
      baseBuffer,
      printBuffer,
      config
    );

    // Return as image
    return new Response(new Uint8Array(previewBuffer), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(previewBuffer.length),
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
