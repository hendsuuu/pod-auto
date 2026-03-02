import sharp from "sharp";
import path from "path";
import { LayoutPreset, ProductType } from "@prisma/client";

export interface ComposerOptions {
  quote: string;
  fontFamily?: string;
  fontSize?: number;
  layoutPreset: LayoutPreset;
  productType: ProductType;
  primaryColor?: string;
  secondaryColor?: string;
  /** When true, render text-only design (no reference image) */
  textOnly?: boolean;
}

interface OutputSize {
  width: number;
  height: number;
}

const PRODUCT_SIZES: Record<string, OutputSize> = {
  TSHIRT: { width: 4500, height: 5400 },
  HOODIE: { width: 4500, height: 5400 },
  CREWNECK: { width: 4500, height: 5400 },
  STICKER: { width: 5000, height: 5000 },
  MUG: { width: 4500, height: 5400 },
  TOTE_BAG: { width: 4500, height: 5400 },
};

/**
 * Dynamic font size calculator
 */
function calculateFontSize(
  text: string,
  maxWidth: number,
  maxHeight: number,
  baseFontSize: number = 200,
): number {
  const charCount = text.length;
  const lineCount = Math.ceil(charCount / 20);

  // Scale down if too many characters
  let fontSize = baseFontSize;
  if (charCount > 60) fontSize = Math.round(baseFontSize * 0.7);
  if (charCount > 100) fontSize = Math.round(baseFontSize * 0.5);
  if (charCount > 150) fontSize = Math.round(baseFontSize * 0.35);

  // Ensure text fits vertically
  const estimatedHeight = lineCount * fontSize * 1.3;
  if (estimatedHeight > maxHeight * 0.8) {
    fontSize = Math.round((maxHeight * 0.8) / (lineCount * 1.3));
  }

  return Math.max(fontSize, 40); // minimum 40px
}

/**
 * Wrap text into lines that fit within maxWidth
 */
function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    if ((currentLine + " " + word).trim().length <= maxCharsPerLine) {
      currentLine = (currentLine + " " + word).trim();
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);

  return lines;
}

/**
 * Create SVG text block for compositing
 */
function createTextSvg(
  text: string,
  width: number,
  height: number,
  options: {
    fontSize: number;
    fontFamily: string;
    color: string;
    yPosition: "top" | "center" | "bottom";
  },
): Buffer {
  const maxChars = Math.floor(width / (options.fontSize * 0.55));
  const lines = wrapText(text, maxChars);
  const lineHeight = options.fontSize * 1.3;
  const totalTextHeight = lines.length * lineHeight;

  let startY: number;
  switch (options.yPosition) {
    case "top":
      startY = options.fontSize + 100;
      break;
    case "bottom":
      startY = height - totalTextHeight - 100;
      break;
    default:
      startY = (height - totalTextHeight) / 2 + options.fontSize;
  }

  const textElements = lines
    .map(
      (line, i) =>
        `<text x="50%" y="${startY + i * lineHeight}" 
          text-anchor="middle" font-family="${options.fontFamily}" 
          font-size="${options.fontSize}" font-weight="900"
          fill="${options.color}">${escapeXml(line)}</text>`,
    )
    .join("\n");

  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    ${textElements}
  </svg>`;

  return Buffer.from(svg);
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Compose a print-ready design file.
 * If referenceBuffer is provided, it becomes the main visual element.
 * Text (quote) is overlaid based on layoutPreset.
 * If no referenceBuffer, creates a text-only design.
 */
export async function composePrintFile(
  options: ComposerOptions,
  referenceBuffer?: Buffer,
): Promise<Buffer> {
  const size = PRODUCT_SIZES[options.productType] || PRODUCT_SIZES.TSHIRT;
  const { width, height } = size;

  const fontSize =
    options.fontSize || calculateFontSize(options.quote, width, height);
  const fontFamily = options.fontFamily || "Arial, sans-serif";
  const primaryColor = options.primaryColor || "#FFFFFF";

  // If we have a reference image and textOnly is not forced, use it as the design
  if (referenceBuffer && !options.textOnly) {
    return composeWithReferenceImage(
      referenceBuffer,
      options.quote,
      width,
      height,
      fontSize,
      fontFamily,
      primaryColor,
      options.layoutPreset,
    );
  }

  // ── Text-only mode (fallback) ──
  // Create transparent base
  let base = sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  }).png();

  const layers: sharp.OverlayOptions[] = [];

  switch (options.layoutPreset) {
    case "TEXT_TOP_MASCOT_CENTER":
    case "MASCOT_CENTER_TEXT_BOTTOM": {
      const textSvg = createTextSvg(options.quote, width, height, {
        fontSize,
        fontFamily,
        color: primaryColor,
        yPosition:
          options.layoutPreset === "TEXT_TOP_MASCOT_CENTER" ? "top" : "bottom",
      });
      layers.push({ input: textSvg });
      break;
    }

    case "BADGE_CIRCLE": {
      // Circle badge with text centered
      const circleSize = Math.min(width, height) * 0.75;
      const circleSvg = Buffer.from(`
        <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
          <circle cx="${width / 2}" cy="${height / 2}" r="${circleSize / 2}" 
            fill="none" stroke="${primaryColor}" stroke-width="12"/>
        </svg>
      `);
      layers.push({ input: circleSvg });

      const textSvg = createTextSvg(options.quote, width, height, {
        fontSize: Math.round(fontSize * 0.8),
        fontFamily,
        color: primaryColor,
        yPosition: "center",
      });
      layers.push({ input: textSvg });
      break;
    }

    case "MINIMAL_TYPOGRAPHY":
    default: {
      const textSvg = createTextSvg(options.quote, width, height, {
        fontSize,
        fontFamily,
        color: primaryColor,
        yPosition: "center",
      });
      layers.push({ input: textSvg });
      break;
    }
  }

  const result = await base.composite(layers).png().toBuffer();
  return result;
}

/**
 * Compose a design using the reference image as the main visual element.
 * The reference image is resized/positioned and text is overlaid.
 */
async function composeWithReferenceImage(
  referenceBuffer: Buffer,
  quote: string,
  width: number,
  height: number,
  fontSize: number,
  fontFamily: string,
  primaryColor: string,
  layoutPreset: LayoutPreset,
): Promise<Buffer> {
  const layers: sharp.OverlayOptions[] = [];

  // Determine image and text regions based on layout
  switch (layoutPreset) {
    case "TEXT_TOP_MASCOT_CENTER": {
      // Text at top 20%, image fills center-bottom 75%
      const imgH = Math.round(height * 0.72);
      const imgW = Math.round(width * 0.85);
      const imgTop = Math.round(height * 0.25);
      const refResized = await sharp(referenceBuffer)
        .resize(imgW, imgH, {
          fit: "inside",
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .toBuffer();
      const meta = await sharp(refResized).metadata();
      layers.push({
        input: refResized,
        left: Math.round((width - (meta.width || imgW)) / 2),
        top: imgTop,
      });

      // Text at top
      const textSvg = createTextSvg(quote, width, Math.round(height * 0.25), {
        fontSize: Math.round(fontSize * 0.7),
        fontFamily,
        color: primaryColor,
        yPosition: "center",
      });
      layers.push({ input: textSvg, top: 0, left: 0 });
      break;
    }

    case "MASCOT_CENTER_TEXT_BOTTOM": {
      // Image fills top-center 72%, text at bottom 25%
      const imgH = Math.round(height * 0.72);
      const imgW = Math.round(width * 0.85);
      const refResized = await sharp(referenceBuffer)
        .resize(imgW, imgH, {
          fit: "inside",
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .toBuffer();
      const meta = await sharp(refResized).metadata();
      layers.push({
        input: refResized,
        left: Math.round((width - (meta.width || imgW)) / 2),
        top: Math.round(height * 0.03),
      });

      // Text at bottom
      const textRegionH = Math.round(height * 0.25);
      const textSvg = createTextSvg(quote, width, textRegionH, {
        fontSize: Math.round(fontSize * 0.7),
        fontFamily,
        color: primaryColor,
        yPosition: "center",
      });
      layers.push({ input: textSvg, top: Math.round(height * 0.75), left: 0 });
      break;
    }

    case "BADGE_CIRCLE": {
      // Image inside a circular badge, centered
      const circleR = Math.round(Math.min(width, height) * 0.35);
      const imgSize = Math.round(circleR * 1.5);
      const refResized = await sharp(referenceBuffer)
        .resize(imgSize, imgSize, { fit: "cover" })
        .toBuffer();

      // Create circular mask
      const circleMask = Buffer.from(
        `<svg width="${imgSize}" height="${imgSize}" xmlns="http://www.w3.org/2000/svg">
          <circle cx="${imgSize / 2}" cy="${imgSize / 2}" r="${imgSize / 2}" fill="white"/>
        </svg>`,
      );
      const maskedImg = await sharp(refResized)
        .composite([{ input: circleMask, blend: "dest-in" }])
        .png()
        .toBuffer();

      layers.push({
        input: maskedImg,
        left: Math.round((width - imgSize) / 2),
        top: Math.round((height - imgSize) / 2) - Math.round(height * 0.08),
      });

      // Circle border
      const borderSvg = Buffer.from(`
        <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
          <circle cx="${width / 2}" cy="${height / 2 - Math.round(height * 0.08)}" r="${imgSize / 2 + 8}" 
            fill="none" stroke="${primaryColor}" stroke-width="12"/>
        </svg>
      `);
      layers.push({ input: borderSvg });

      // Text below the circle
      const textY = Math.round(height / 2 + imgSize / 2 - height * 0.02);
      const textRegionH = height - textY;
      const textSvg = createTextSvg(quote, width, textRegionH, {
        fontSize: Math.round(fontSize * 0.6),
        fontFamily,
        color: primaryColor,
        yPosition: "center",
      });
      layers.push({ input: textSvg, top: textY, left: 0 });
      break;
    }

    case "MINIMAL_TYPOGRAPHY":
    default: {
      // Image fills full canvas, text overlaid centered
      const refResized = await sharp(referenceBuffer)
        .resize(Math.round(width * 0.9), Math.round(height * 0.9), {
          fit: "inside",
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .toBuffer();
      const meta = await sharp(refResized).metadata();
      layers.push({
        input: refResized,
        left: Math.round((width - (meta.width || 0)) / 2),
        top: Math.round((height - (meta.height || 0)) / 2),
      });
      break;
    }
  }

  // Create transparent base and composite
  const result = await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .png()
    .composite(layers)
    .png()
    .toBuffer();

  return result;
}
