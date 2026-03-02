import { NextRequest, NextResponse } from "next/server";
import { exchangeCode } from "@/lib/etsy/oauth";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";

/**
 * GET /api/connect/etsy/callback — Handle Etsy OAuth callback
 */
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const errorParam = url.searchParams.get("error");

    if (errorParam) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/connections?error=${errorParam}`
      );
    }

    if (!code || !state) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/connections?error=missing_params`
      );
    }

    const cookieStore = await cookies();
    const storedState = cookieStore.get("etsy_state")?.value;
    const verifier = cookieStore.get("etsy_verifier")?.value;

    if (state !== storedState) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/connections?error=state_mismatch`
      );
    }

    if (!verifier) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/connections?error=missing_verifier`
      );
    }

    // Exchange code for tokens
    const tokens = await exchangeCode(code, verifier);

    // Store connection
    await prisma.connection.upsert({
      where: { type: "ETSY" },
      create: {
        type: "ETSY",
        isActive: true,
        credentials: tokens as unknown as Prisma.InputJsonValue,
        lastConnectedAt: new Date(),
      },
      update: {
        isActive: true,
        credentials: tokens as unknown as Prisma.InputJsonValue,
        lastConnectedAt: new Date(),
      },
    });

    // Clear cookies
    cookieStore.delete("etsy_verifier");
    cookieStore.delete("etsy_state");

    await prisma.auditLog.create({
      data: {
        action: "CONNECT_ETSY",
        entity: "Connection",
        details: { userId: tokens.userId },
      },
    });

    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/connections?success=etsy`
    );
  } catch (err) {
    console.error("Etsy OAuth callback error:", err);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/connections?error=callback_failed`
    );
  }
}
