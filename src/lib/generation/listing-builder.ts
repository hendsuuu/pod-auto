import { ProductType } from "@prisma/client";

// ─── Pricing Rules ────────────────────────────────────

const BASE_PRICES: Record<string, number> = {
  TSHIRT: 24.99,
  HOODIE: 44.99,
  CREWNECK: 39.99,
  STICKER: 4.99,
  MUG: 16.99,
  TOTE_BAG: 19.99,
};

export interface ListingContent {
  title: string;
  description: string;
  tags: string[];
  price: number;
  hookText: string;
  productDetails: string;
  careInstructions: string;
  shippingInfo: string;
}

/**
 * Generate a listing title (max 140 chars)
 */
function generateTitle(
  quote: string,
  productType: ProductType,
  keywords: string[]
): string {
  const productName = productType.replace("_", " ").toLowerCase();
  const keywordStr = keywords.slice(0, 2).join(" ");

  let title = `${quote} | ${productName} | ${keywordStr}`;

  // Truncate to 140 chars
  if (title.length > 140) {
    title = title.substring(0, 137) + "...";
  }

  return title;
}

/**
 * Generate 13 tags for Etsy listing
 */
function generateTags(
  quote: string,
  productType: ProductType,
  keywords: string[]
): string[] {
  const productName = productType.replace("_", " ").toLowerCase();
  const quoteWords = quote
    .split(" ")
    .filter((w) => w.length > 3)
    .slice(0, 3);

  const tags = [
    productName,
    `${productName} gift`,
    "funny shirt",
    "graphic tee",
    "gift for him",
    "gift for her",
    "trendy",
    "unique gift",
    ...keywords.slice(0, 3),
    ...quoteWords,
  ];

  // Deduplicate and limit to 13
  return [...new Set(tags)].slice(0, 13).map((t) => t.substring(0, 20));
}

/**
 * Generate listing description with sections
 */
function generateDescription(sections: {
  hook: string;
  details: string;
  care: string;
  shipping: string;
}): string {
  return `${sections.hook}

📦 PRODUCT DETAILS
${sections.details}

🧼 CARE INSTRUCTIONS
${sections.care}

🚚 SHIPPING
${sections.shipping}

⭐ Thank you for shopping with us! Leave a review and share your photos!`;
}

/**
 * Build a complete listing draft content
 */
export function buildListingContent(
  quote: string,
  productType: ProductType,
  keywords: string[]
): ListingContent {
  const productName = productType.replace("_", " ");

  const hookText = `Stand out from the crowd with this amazing ${productName.toLowerCase()}! "${quote}" — Perfect for anyone who loves unique, bold designs.`;

  const productDetails = `• Premium quality ${productName.toLowerCase()}
• Vibrant, long-lasting print
• Comfortable fit for everyday wear
• Available in multiple sizes
• Printed on demand just for you`;

  const careInstructions = `• Machine wash cold, inside out
• Tumble dry low
• Do not bleach
• Iron on low heat if needed
• Do not dry clean`;

  const shippingInfo = `• Production time: 2-5 business days
• Standard shipping: 5-10 business days
• Express shipping available at checkout
• Tracking number provided`;

  const description = generateDescription({
    hook: hookText,
    details: productDetails,
    care: careInstructions,
    shipping: shippingInfo,
  });

  return {
    title: generateTitle(quote, productType, keywords),
    description,
    tags: generateTags(quote, productType, keywords),
    price: BASE_PRICES[productType] || 24.99,
    hookText,
    productDetails,
    careInstructions,
    shippingInfo,
  };
}
