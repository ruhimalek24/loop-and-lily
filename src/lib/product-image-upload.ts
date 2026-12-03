/**
 * Validation for product photos uploaded by the admin.
 * - Allowed: JPEG, PNG, WebP. The type is detected from the file's first bytes ("magic bytes"), because
 *   the file name and the browser's Content-Type are chosen by the sender and can lie.
 * - SVG is not allowed: an SVG is a document that can contain scripts.
 * - Max 2 MB (the database CHECK constraint enforces the same limit).
 */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];
/** For the <input type="file" accept="..."> attribute. */
export const IMAGE_ACCEPT = IMAGE_TYPES.join(",");

export interface ImageUpload {
  bytes: Uint8Array<ArrayBuffer>;
  contentType: ImageType;
}

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  bytes.length >= offset + signature.length && signature.every((byte, index) => bytes[offset + index] === byte);

/** Returns the real image type from the first bytes, or null when it is not a JPEG / PNG / WebP. */
export function detectImageType(bytes: Uint8Array): ImageType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  // "RIFF" <4-byte size> "WEBP"
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}

export type ImageUploadResult = { ok: true; upload: ImageUpload | null } | { ok: false; error: string };

/**
 * Reads the file field of a form. No file chosen → { ok: true, upload: null }.
 * The size is checked BEFORE the bytes are read into memory.
 */
export async function readImageUpload(value: FormDataEntryValue | null): Promise<ImageUploadResult> {
  if (value === null || typeof value === "string" || value.size === 0) return { ok: true, upload: null };
  if (value.size > MAX_IMAGE_BYTES) return { ok: false, error: "The image must be 2 MB or smaller." };

  const bytes = new Uint8Array(await value.arrayBuffer());
  const contentType = detectImageType(bytes);
  if (!contentType) return { ok: false, error: "Upload a JPEG, PNG or WebP image." };
  return { ok: true, upload: { bytes, contentType } };
}
