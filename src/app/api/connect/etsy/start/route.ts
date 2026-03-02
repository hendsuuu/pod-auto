import { NextRequest, NextResponse } from "next/server";
import { generatePKCE, buildAuthUrl } from "@/lib/etsy/oauth";
import { cookies } from "next/headers";

/**
 * GET /api/connect/etsy/start — Start Etsy OAuth flow
 */
export async function GET(req: NextRequest) {
  try {
    const { verifier, challenge, state } = generatePKCE();

    // Store verifier and state in cookies for callback
    const cookieStore = await cookies();
    cookieStore.set("etsy_verifier", verifier, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600, // 10 minutes
      path: "/",
    });
    cookieStore.set("etsy_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600,
      path: "/",
    });

    const authUrl = buildAuthUrl(challenge, state);

    return NextResponse.redirect(authUrl);
  } catch (err) {
    console.error("Etsy OAuth start error:", err);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/connections?error=oauth_start_failed`
    );
  }
}
