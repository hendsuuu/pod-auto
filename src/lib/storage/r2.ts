import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { v4 as uuidv4 } from "uuid";

const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

const BUCKET = process.env.R2_BUCKET_NAME!;
const PUBLIC_URL = process.env.R2_PUBLIC_URL!;

export type StorageFolder =
  | "references"
  | "designs/print"
  | "designs/mockups"
  | "templates";

/**
 * Build a deterministic R2 key
 */
export function buildKey(
  folder: string,
  entityId: string,
  filename?: string,
  subfolder?: string
): string {
  const parts = [folder, entityId];
  if (subfolder) parts.push(subfolder);
  parts.push(filename || `${uuidv4()}.png`);
  return parts.join("/");
}

/**
 * Upload a file buffer to R2
 */
export async function uploadFile(
  key: string,
  body: Buffer,
  contentType: string = "image/png"
): Promise<{ url: string; key: string }> {
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );

  return {
    url: `${PUBLIC_URL}/${key}`,
    key,
  };
}

/**
 * Get a signed URL for private access
 */
export async function getPresignedUrl(
  key: string,
  expiresIn: number = 3600
): Promise<string> {
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: BUCKET, Key: key }),
    { expiresIn }
  );
}

/**
 * Delete a file from R2
 */
export async function deleteFile(key: string): Promise<void> {
  await s3.send(
    new DeleteObjectCommand({
      Bucket: BUCKET,
      Key: key,
    })
  );
}

/**
 * Upload reference image
 */
export async function uploadReference(
  referenceId: string,
  buffer: Buffer,
  ext: string = "jpg"
): Promise<{ url: string; key: string }> {
  const key = buildKey("references", referenceId, `${uuidv4()}.${ext}`);
  return uploadFile(key, buffer, `image/${ext === "jpg" ? "jpeg" : ext}`);
}

/**
 * Upload print file
 */
export async function uploadPrintFile(
  designId: string,
  variant: string,
  buffer: Buffer
): Promise<{ url: string; key: string }> {
  const key = buildKey("designs", designId, `${variant}.png`, "print");
  return uploadFile(key, buffer, "image/png");
}

/**
 * Upload mockup render
 */
export async function uploadMockup(
  designId: string,
  productType: string,
  colorKey: string,
  buffer: Buffer
): Promise<{ url: string; key: string }> {
  const key = `designs/${designId}/mockups/${productType}/${colorKey}/${uuidv4()}.jpg`;
  return uploadFile(key, buffer, "image/jpeg");
}

export { s3, BUCKET };
