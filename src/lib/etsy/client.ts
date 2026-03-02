import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { refreshTokens } from "./oauth";

const ETSY_BASE_URL = "https://openapi.etsy.com";

interface EtsyCredentials {
  accessToken: string;
  refreshToken: string;
  userId: string;
  expiresAt: number;
}

/**
 * Get valid Etsy credentials, refreshing if expired
 */
async function getCredentials(): Promise<EtsyCredentials> {
  const connection = await prisma.connection.findUnique({
    where: { type: "ETSY" },
  });

  if (!connection || !connection.credentials) {
    throw new Error("Etsy not connected. Please connect via OAuth first.");
  }

  const creds = connection.credentials as unknown as EtsyCredentials;

  // Refresh if expired (with 5 min buffer)
  if (Date.now() > creds.expiresAt - 300000) {
    const newTokens = await refreshTokens(creds.refreshToken);

    await prisma.connection.update({
      where: { type: "ETSY" },
      data: {
        credentials: newTokens as unknown as Prisma.InputJsonValue,
        lastConnectedAt: new Date(),
      },
    });

    return newTokens;
  }

  return creds;
}

/**
 * Make an authenticated Etsy API request
 */
async function etsyRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const creds = await getCredentials();

  const headers: Record<string, string> = {
    "x-api-key": `${process.env.ETSY_API_KEY}`,
    Authorization: `Bearer ${creds.userId}.${creds.accessToken}`,
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  const response = await fetch(`${ETSY_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  // Handle rate limiting
  if (response.status === 429) {
    const retryAfter = parseInt(response.headers.get("retry-after") || "5");
    await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
    return etsyRequest<T>(path, options); // Retry
  }

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Etsy API error (${response.status}): ${errorText}`);
  }

  return response.json() as Promise<T>;
}

/**
 * Create a draft listing on Etsy
 */
export async function createListing(data: {
  title: string;
  description: string;
  tags: string[];
  price: number;
  quantity?: number;
  taxonomyId?: number;
  shippingProfileId?: number;
  shopId: string;
}): Promise<{ listing_id: number }> {
  const creds = await getCredentials();

  return etsyRequest(`/v3/application/shops/${data.shopId}/listings`, {
    method: "POST",
    body: JSON.stringify({
      title: data.title,
      description: data.description,
      tags: data.tags,
      price: data.price,
      quantity: data.quantity || 999,
      taxonomy_id: data.taxonomyId || 482, // Clothing > Shirts
      who_made: "someone_else",
      when_made: "made_to_order",
      is_supply: false,
      should_auto_renew: true,
      type: "physical",
      shipping_profile_id: data.shippingProfileId,
    }),
  });
}

/**
 * Upload an image to an Etsy listing
 */
export async function uploadListingImage(
  shopId: string,
  listingId: number,
  imageBuffer: Buffer,
  rank: number = 1
): Promise<{ listing_image_id: number }> {
  const creds = await getCredentials();
  const formData = new FormData();
  formData.append("image", new Blob([new Uint8Array(imageBuffer)]), "mockup.jpg");
  formData.append("rank", String(rank));

  const response = await fetch(
    `${ETSY_BASE_URL}/v3/application/shops/${shopId}/listings/${listingId}/images`,
    {
      method: "POST",
      headers: {
        "x-api-key": `${process.env.ETSY_API_KEY}`,
        Authorization: `Bearer ${creds.userId}.${creds.accessToken}`,
      },
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to upload image: ${await response.text()}`);
  }

  return response.json();
}

export { etsyRequest, getCredentials };
