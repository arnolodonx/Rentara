import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatRupiah,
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
  });

  it("calculates rental days cleanly with minimum 1 day", () => {
    const start = new Date("2026-12-20T00:00:00Z");
    const end = new Date("2026-12-23T00:00:00Z");
    assert.equal(calculateRentalDays(start, end), 3);

    const sameMoment = calculateRentalDays(start, start);
    assert.equal(sameMoment, 1);
  });

  it("computes service fee with minimum Rp 1.000 floor", () => {
    assert.equal(calculateServiceFee(10000), 1000); // 5% of 10k = 500 -> floor 1000
    assert.equal(calculateServiceFee(100000), 5000); // 5% of 100k = 5000
  });

  it("computes server-authoritative grand total breakdown", () => {
    const breakdown = calculateGrandTotal(50000, 4, 100000);
    assert.equal(breakdown.rentalDays, 4);
    assert.equal(breakdown.subtotal, 200000);
    assert.equal(breakdown.serviceFee, 10000);
    assert.equal(breakdown.depositAmount, 100000);
    assert.equal(breakdown.grandTotal, 210000); // deposit tracked separately
  });

  it("calculates pagination metadata accurately", () => {
    const meta = getPaginationMeta(25, 2, 10);
    assert.equal(meta.total, 25);
    assert.equal(meta.page, 2);
    assert.equal(meta.limit, 10);
    assert.equal(meta.totalPages, 3);
    assert.equal(meta.hasNext, true);
    assert.equal(meta.hasPrev, true);
  });

  it("exposes Indonesian labels for booking and product statuses", () => {
    assert.equal(bookingStatusLabels.PENDING_OWNER, "Menunggu Persetujuan");
    assert.equal(bookingStatusLabels.COMPLETED, "Selesai");
    assert.equal(productStatusLabels.PAUSED, "Dijeda");
  });
});
