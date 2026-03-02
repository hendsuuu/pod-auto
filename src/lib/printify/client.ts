const PRINTIFY_BASE_URL = "https://api.printify.com/v1";

/**
 * Make an authenticated Printify API request
 */
async function printifyRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${PRINTIFY_BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.PRINTIFY_API_KEY}`,
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Printify API error (${response.status}): ${errorText}`);
  }

  return response.json() as Promise<T>;
}

/**
 * Get shop details
 */
export async function getShop(shopId?: string) {
  const id = shopId || process.env.PRINTIFY_SHOP_ID;
  return printifyRequest(`/shops/${id}.json`);
}

/**
 * Upload an image to Printify
 */
export async function uploadImage(
  fileName: string,
  imageUrl: string
): Promise<{ id: string; file_name: string }> {
  return printifyRequest("/uploads/images.json", {
    method: "POST",
    body: JSON.stringify({
      file_name: fileName,
      url: imageUrl,
    }),
  });
}

/**
 * Create a product on Printify
 */
export async function createProduct(data: {
  title: string;
  description: string;
  blueprintId: number;
  printProviderId: number;
  variants: Array<{
    id: number;
    price: number;
    is_enabled: boolean;
  }>;
  printAreas: Array<{
    variant_ids: number[];
    placeholders: Array<{
      position: string;
      images: Array<{
        id: string;
        x: number;
        y: number;
        scale: number;
        angle: number;
      }>;
    }>;
  }>;
  shopId?: string;
}): Promise<{ id: string }> {
  const id = data.shopId || process.env.PRINTIFY_SHOP_ID;

  return printifyRequest(`/shops/${id}/products.json`, {
    method: "POST",
    body: JSON.stringify({
      title: data.title,
      description: data.description,
      blueprint_id: data.blueprintId,
      print_provider_id: data.printProviderId,
      variants: data.variants,
      print_areas: data.printAreas,
    }),
  });
}

/**
 * Publish a product to connected sales channel
 */
export async function publishProduct(
  productId: string,
  shopId?: string
): Promise<void> {
  const id = shopId || process.env.PRINTIFY_SHOP_ID;

  await printifyRequest(`/shops/${id}/products/${productId}/publish.json`, {
    method: "POST",
    body: JSON.stringify({
      title: true,
      description: true,
      images: true,
      variants: true,
      tags: true,
    }),
  });
}

/**
 * Get available blueprints (product types)
 */
export async function getBlueprints(): Promise<
  Array<{ id: number; title: string }>
> {
  return printifyRequest("/catalog/blueprints.json");
}

/**
 * Get print providers for a blueprint
 */
export async function getPrintProviders(
  blueprintId: number
): Promise<Array<{ id: number; title: string }>> {
  return printifyRequest(
    `/catalog/blueprints/${blueprintId}/print_providers.json`
  );
}

export { printifyRequest };
