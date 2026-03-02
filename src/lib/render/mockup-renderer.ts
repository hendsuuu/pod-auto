import sharp from "sharp";

export interface MockupConfig {
  output: {
    width: number;
    height: number;
    format: "jpg" | "png";
    quality: number;
  };
  printArea: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  scaleMode: "contain" | "cover";
  anchor: "center" | "top" | "bottom";
  realism: {
    shadowOpacity: number;
    shadowBlur: number;
    noise: number;
  };
}

/**
 * Render a mockup by compositing a print file onto a base template image.
 *
 * 1. Load base template image
 * 2. Resize print file to fit the print area
 * 3. Composite onto base
 * 4. Apply realism effects (shadow, noise)
 * 5. Return output buffer
 */
export async function renderMockup(
  baseImageBuffer: Buffer,
  printFileBuffer: Buffer,
  config: MockupConfig
): Promise<Buffer> {
  const { output, printArea, scaleMode, realism } = config;

  // Resize print file to fit print area
  const resizedPrint = await sharp(printFileBuffer)
    .resize(printArea.w, printArea.h, {
      fit: scaleMode === "contain" ? "inside" : "cover",
      position: "centre",
    })
    .toBuffer();

  // Get resized dimensions for centering
  const resizedMeta = await sharp(resizedPrint).metadata();
  const rw = resizedMeta.width || printArea.w;
  const rh = resizedMeta.height || printArea.h;

  // Calculate offset to center within print area
  const offsetX = printArea.x + Math.floor((printArea.w - rw) / 2);
  const offsetY = printArea.y + Math.floor((printArea.h - rh) / 2);

  // Create shadow layer if shadow opacity > 0
  const layers: sharp.OverlayOptions[] = [];

  if (realism.shadowOpacity > 0) {
    const shadowLayer = await sharp(resizedPrint)
      .blur(realism.shadowBlur || 14)
      .modulate({ brightness: 0 })
      .ensureAlpha(realism.shadowOpacity)
      .toBuffer();

    layers.push({
      input: shadowLayer,
      left: offsetX + 4,
      top: offsetY + 4,
    });
  }

  // Add print file layer
  layers.push({
    input: resizedPrint,
    left: offsetX,
    top: offsetY,
  });

  // Composite all layers onto base image
  let result = sharp(baseImageBuffer)
    .resize(output.width, output.height)
    .composite(layers);

  // Output
  if (output.format === "jpg") {
    result = result.jpeg({ quality: output.quality });
  } else {
    result = result.png({ quality: output.quality });
  }

  return result.toBuffer();
}

/**
 * Generate a preview mockup at reduced resolution
 */
export async function renderMockupPreview(
  baseImageBuffer: Buffer,
  printFileBuffer: Buffer,
  config: MockupConfig
): Promise<Buffer> {
  const previewConfig: MockupConfig = {
    ...config,
    output: {
      ...config.output,
      width: Math.round(config.output.width / 3),
      height: Math.round(config.output.height / 3),
      quality: 60,
    },
    printArea: {
      x: Math.round(config.printArea.x / 3),
      y: Math.round(config.printArea.y / 3),
      w: Math.round(config.printArea.w / 3),
      h: Math.round(config.printArea.h / 3),
    },
  };

  return renderMockup(baseImageBuffer, printFileBuffer, previewConfig);
}
