import crypto from "crypto";

const ETSY_BASE_URL = "https://openapi.etsy.com";

interface EtsyTokens {
  accessToken: string;
  refreshToken: string;
  userId: string;
  expiresAt: number;
}

/**
 * Generate PKCE challenge for Etsy OAuth
 */
export function generatePKCE(): {
  verifier: string;
  challenge: string;
  state: string;
} {
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto
    .createHash("sha256")
    .update(verifier)
    .digest("base64url");
  const state = crypto.randomBytes(16).toString("hex");

  return { verifier, challenge, state };
}

/**
 * Build Etsy OAuth authorization URL
 */
export function buildAuthUrl(
  challenge: string,
  state: string,
  scopes: string[] = [
    "listings_r",
    "listings_w",
    "listings_d",
    "shops_r",
    "shops_w",
  ]
): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.ETSY_API_KEY!,
    redirect_uri: process.env.ETSY_REDIRECT_URI!,
    scope: scopes.join(" "),
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });

  return `https://www.etsy.com/oauth/connect?${params.toString()}`;
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeCode(
  code: string,
  verifier: string
): Promise<EtsyTokens> {
  const response = await fetch(`${ETSY_BASE_URL}/v3/public/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: process.env.ETSY_API_KEY!,
      redirect_uri: process.env.ETSY_REDIRECT_URI!,
      code,
      code_verifier: verifier,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Etsy token exchange failed: ${error}`);
  }

  const data = await response.json();

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    userId: String(data.user_id || ""),
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

/**
 * Refresh expired Etsy tokens
 */
export async function refreshTokens(
  refreshToken: string
): Promise<EtsyTokens> {
  const response = await fetch(`${ETSY_BASE_URL}/v3/public/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: process.env.ETSY_API_KEY!,
      refresh_token: refreshToken,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Etsy token refresh failed: ${error}`);
  }

  const data = await response.json();

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    userId: String(data.user_id || ""),
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}
