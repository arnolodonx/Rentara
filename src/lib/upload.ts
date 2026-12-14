import { randomBytes } from "crypto";
import { join, resolve, sep } from "path";

export const IMAGE_MIME_EXTENSIONS = new Map<string, string[]>([
  ["image/jpeg", ["jpg", "jpeg"]],
  ["image/png", ["png"]],
  ["image/webp", ["webp"]],
]);

export function getUploadBaseDir(): string {
  return (process.env.UPLOAD_DIR || "uploads").replace(/^\.?\//, "");
}

export function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

export type ValidatedImageResult =
  | { ok: true; buffer: Buffer; ext: string; mimeType: string }
  | { ok: false; code: string; message: string };

/**
 * Validates uploaded image MIME type, extension, size, and magic bytes.
 */
export async function validateUploadedImage(
  file: File | null,
  maxBytes: number,
  maxLabel: string
): Promise<ValidatedImageResult> {
  if (!file || typeof file === "string") {
    return { ok: false, code: "NO_FILE", message: "Pilih file foto terlebih dahulu." };
  }

  const allowedExtensions = IMAGE_MIME_EXTENSIONS.get(file.type);
  if (!allowedExtensions) {
    return {
      ok: false,
      code: "INVALID_FILE_TYPE",
      message: "Format foto tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.",
    };
  }

  if (file.size <= 0) {
    return { ok: false, code: "EMPTY_FILE", message: "File foto tidak valid atau kosong." };
  }

  if (file.size > maxBytes) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      message: `Ukuran foto melebihi batas maksimal ${maxLabel}.`,
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!hasValidImageMagicBytes(buffer, file.type)) {
    return {
      ok: false,
      code: "INVALID_FILE_CONTENT",
      message: "Konten file tidak sesuai dengan format JPG, JPEG, PNG, atau WEBP.",
    };
  }

  const originalExt = file.name.split(".").pop()?.toLowerCase() || "";
  const ext = allowedExtensions.includes(originalExt) ? originalExt : allowedExtensions[0];

  return { ok: true, buffer, ext, mimeType: file.type };
}

export function generateUniqueFilename(ext: string): string {
  return `${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;
}

/**
 * Resolves a storage key safely inside a root directory, preventing path traversal.
 */
export function resolveSafeStoragePath(rootDir: string, storageKey: string): string | null {
  const safeRoot = resolve(rootDir);
  const candidate = resolve(join(safeRoot, storageKey));
  if (!candidate.startsWith(safeRoot + sep)) {
    return null;
  }
  return candidate;
}
