import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { APP_CONFIG, ALLOWED_IMAGE_MIMES, clampPageSize } from "../src/lib/constants";

describe("src/lib/constants", () => {
  it("menetapkan batas upload dan pagination yang valid", () => {
    assert.ok(APP_CONFIG.maxAvatarBytes > 0);
    assert.ok(APP_CONFIG.maxProductImageBytes >= APP_CONFIG.maxAvatarBytes);
    assert.ok(APP_CONFIG.defaultPageSize <= APP_CONFIG.maxPageSize);
    assert.deepEqual([...ALLOWED_IMAGE_MIMES], ["image/jpeg", "image/png", "image/webp"]);
  });

  it("membatasi ukuran halaman pada rentang yang diizinkan", () => {
    assert.equal(clampPageSize(0), APP_CONFIG.defaultPageSize);
    assert.equal(clampPageSize(-5), APP_CONFIG.defaultPageSize);
    assert.equal(clampPageSize(100), APP_CONFIG.maxPageSize);
    assert.equal(clampPageSize(15.9), 15);
  });
});
