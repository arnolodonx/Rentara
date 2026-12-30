import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatRupiah,
  formatDate,
  formatDateShort,
  generateSlug,
  calculateRentalDays,
  calculateServiceFee,
  calculateGrandTotal,
  getPaginationMeta,
  bookingStatusLabels,
  productStatusLabels,
} from "../src/lib/utils";

describe("src/lib/utils", () => {
  it("formats rupiah currency cleanly without decimals", () => {
    const formatted = formatRupiah(75000);
    assert.ok(formatted.includes("Rp"));
    assert.ok(formatted.includes("75.000"));
  });

  it("generates lowercase URL-safe slugs with random suffix", () => {
    const slug = generateSlug("Kamera Canon EOS M50!");
    assert.match(slug, /^kamera-canon-eos-m50-[a-z0-9]+$/);

    const trimmed = generateSlug("  --Tripod Pro--  ");
    assert.match(trimmed, /^tripod-pro-[a-z0-9]+$/);

    const fallback = generateSlug("!!!");
    assert.match(fallback, /^produk-[a-z0-9]+$/);
  });

  it("calculates rental days cleanly from date range", () => {
    const start = new Date("2026-12-20T00:00:00Z");
    const end = new Date("2026-12-23T00:00:00Z");
    assert.equal(calculateRentalDays(start, end), 3);

    const sameMoment = calculateRentalDays(start, start);
    assert.equal(sameMoment, 0);
  });

  it("computes service fee with minimum Rp 1.000 floor", () => {
    assert.equal(calculateServiceFee(10000), 1000); // 5% of 10k = 500 -> floor 1000
    assert.equal(calculateServiceFee(100000), 5000); // 5% of 100k = 5000
  });

  it("falls back to default service fee config when env vars are invalid", () => {
    const prevPercent = process.env.SERVICE_FEE_PERCENT;
    const prevMin = process.env.SERVICE_FEE_MINIMUM;
    try {
      process.env.SERVICE_FEE_PERCENT = "invalid";
      process.env.SERVICE_FEE_MINIMUM = "-10";
      assert.equal(calculateServiceFee(10000), 1000);
      assert.equal(calculateServiceFee(100000), 5000);
    } finally {
      if (prevPercent === undefined) delete process.env.SERVICE_FEE_PERCENT;
      else process.env.SERVICE_FEE_PERCENT = prevPercent;
      if (prevMin === undefined) delete process.env.SERVICE_FEE_MINIMUM;
      else process.env.SERVICE_FEE_MINIMUM = prevMin;
    }
  });

  it("formats dates in Asia/Jakarta timezone with Indonesian locale", () => {
    const sample = new Date("2026-08-17T03:00:00Z"); // 10:00 WIB
    assert.equal(formatDate(sample), "17 Agustus 2026");
    assert.equal(formatDateShort(sample), "17 Agt 2026");
  });

  it("computes server-authoritative grand total breakdown", () => {
    const breakdown = calculateGrandTotal(50000, 4);
    assert.equal(breakdown.subtotal, 200000);
    assert.equal(breakdown.serviceFee, 10000);
    assert.equal(breakdown.grandTotal, 210000);
  });

  it("calculates pagination metadata accurately", () => {
    const meta = getPaginationMeta(25, 2, 10);
    assert.equal(meta.total, 25);
    assert.equal(meta.page, 2);
    assert.equal(meta.limit, 10);
    assert.equal(meta.totalPages, 3);
    assert.equal(meta.hasNext, true);
    assert.equal(meta.hasPrev, true);

    const zeroLimit = getPaginationMeta(5, 1, 0);
    assert.equal(zeroLimit.limit, 1);
    assert.equal(zeroLimit.totalPages, 5);
  });

  it("exposes Indonesian labels for booking and product statuses", () => {
    assert.equal(bookingStatusLabels.PENDING_OWNER, "Menunggu Persetujuan");
    assert.equal(bookingStatusLabels.COMPLETED, "Selesai");
    assert.equal(productStatusLabels.PAUSED, "Dijeda");
  });
});
