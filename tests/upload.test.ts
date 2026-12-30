import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import {
  getUploadBaseDir,
  hasValidImageMagicBytes,
  validateUploadedImage,
  generateUniqueFilename,
  resolveSafeStoragePath,
} from "../src/lib/upload";

const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const WEBP_BYTES = Buffer.from("RIFF\x24\x00\x00\x00WEBPVP8 ", "binary");

describe("src/lib/upload", () => {
  it("strips leading relative prefix from getUploadBaseDir", () => {
    const prev = process.env.UPLOAD_DIR;
    try {
      delete process.env.UPLOAD_DIR;
      assert.equal(getUploadBaseDir(), "uploads");

      process.env.UPLOAD_DIR = "./custom-uploads";
      assert.equal(getUploadBaseDir(), "custom-uploads");
    } finally {
      if (prev === undefined) {
        delete process.env.UPLOAD_DIR;
      } else {
        process.env.UPLOAD_DIR = prev;
      }
    }
  });

  it("validates JPEG, PNG, and WEBP magic bytes accurately", () => {
    assert.equal(hasValidImageMagicBytes(JPEG_BYTES, "image/jpeg"), true);
    assert.equal(hasValidImageMagicBytes(PNG_BYTES, "image/png"), true);
    assert.equal(hasValidImageMagicBytes(WEBP_BYTES, "image/webp"), true);

    assert.equal(hasValidImageMagicBytes(Buffer.from("short"), "image/jpeg"), false);
    assert.equal(hasValidImageMagicBytes(PNG_BYTES, "image/jpeg"), false);
    assert.equal(hasValidImageMagicBytes(JPEG_BYTES, "image/gif"), false);
  });

  it("rejects missing, unsupported, oversized, and spoofed image uploads", async () => {
    const missing = await validateUploadedImage(null, 1024, "1KB");
    assert.equal(missing.ok, false);
    if (!missing.ok) assert.equal(missing.code, "NO_FILE");

    const badMime = new File([JPEG_BYTES], "doc.pdf", { type: "application/pdf" });
    const mimeResult = await validateUploadedImage(badMime, 1024, "1KB");
    assert.equal(mimeResult.ok, false);
    if (!mimeResult.ok) assert.equal(mimeResult.code, "INVALID_FILE_TYPE");

    const tooBig = new File([Buffer.alloc(2048)], "big.jpg", { type: "image/jpeg" });
    const sizeResult = await validateUploadedImage(tooBig, 1024, "1KB");
    assert.equal(sizeResult.ok, false);
    if (!sizeResult.ok) assert.equal(sizeResult.code, "FILE_TOO_LARGE");

    const spoofed = new File([Buffer.from("not-really-a-jpeg-image")], "fake.jpg", {
      type: "image/jpeg",
    });
    const contentResult = await validateUploadedImage(spoofed, 1024, "1KB");
    assert.equal(contentResult.ok, false);
    if (!contentResult.ok) assert.equal(contentResult.code, "INVALID_FILE_CONTENT");
  });

  it("accepts valid image upload and normalizes extension", async () => {
    const valid = new File([PNG_BYTES], "avatar.jpg", { type: "image/png" });
    const result = await validateUploadedImage(valid, 1024, "1KB");
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.ext, "png");
      assert.equal(result.mimeType, "image/png");
      assert.equal(result.buffer.length, PNG_BYTES.length);
    }
  });

  it("generates unique filenames with the requested extension", () => {
    const first = generateUniqueFilename("webp");
    const second = generateUniqueFilename("webp");
    assert.match(first, /^\d+-[a-f0-9]{12}\.webp$/);
    assert.notEqual(first, second);
  });

  it("blocks path traversal in resolveSafeStoragePath", () => {
    const root = resolve("uploads");
    const safe = resolveSafeStoragePath(root, "products/item.jpg");
    assert.ok(safe !== null && safe.endsWith("item.jpg"));

    assert.equal(resolveSafeStoragePath(root, "../.env"), null);
    assert.equal(resolveSafeStoragePath(root, "products/../../etc/passwd"), null);
    assert.equal(resolveSafeStoragePath(root, "."), null);
  });
});
