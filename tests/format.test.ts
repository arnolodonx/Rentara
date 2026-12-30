import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeIndonesianPhone,
  isSafeUrl,
  truncateText,
} from "../src/lib/format";

describe("src/lib/format", () => {
  it("menormalkan nomor telepon Indonesia dari format +62 atau pemisah", () => {
    assert.equal(normalizeIndonesianPhone("+62 812-3456-7890"), "081234567890");
    assert.equal(normalizeIndonesianPhone("628123456789"), "08123456789");
    assert.equal(normalizeIndonesianPhone("0812 3456 789"), "08123456789");
    assert.equal(normalizeIndonesianPhone(null), "");
  });

  it("memvalidasi URL aman dan menolak skema berbahaya", () => {
    assert.equal(isSafeUrl("/marketplace"), true);
    assert.equal(isSafeUrl("https://rentara.ac.id"), true);
    assert.equal(isSafeUrl("http://localhost:3000/api/v1/health"), true);

    assert.equal(isSafeUrl("//evil.example/path"), false);
    assert.equal(isSafeUrl("javascript:alert(1)"), false);
    assert.equal(isSafeUrl("data:text/html,<script>"), false);
    assert.equal(isSafeUrl(""), false);
  });

  it("memotong teks panjang dengan ellipsis", () => {
    assert.equal(truncateText("Kamera Sony A6000", 30), "Kamera Sony A6000");
    assert.equal(truncateText("Kamera Sony A6000 lengkap", 11), "Kamera Sony…");
    assert.equal(truncateText(undefined, 10), "");
    assert.equal(truncateText("Halo", 0), "");
  });
});
