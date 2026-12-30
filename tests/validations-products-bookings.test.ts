import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createProductSchema,
  availabilityBlockSchema,
  createBookingSchema,
  searchSchema,
  bookingsQuerySchema,
} from "../src/lib/validations";

const SAMPLE_CUID = "cm00000000000000000000001";

describe("src/lib/validations (products & bookings)", () => {
  it("validates complete createProductSchema payload", () => {
    const res = createProductSchema.safeParse({
      title: "Kamera Mirrorless Sony A6000",
      categoryId: SAMPLE_CUID,
      description: "Kamera kondisi mulus lengkap dengan lensa kit dan tas.",
      condition: "LIKE_NEW",
      pricePerDay: 85000,
      depositAmount: 150000,
      location: "Kampus UI Depok",
    });
    assert.equal(res.success, true);
  });

  it("rejects negative prices in createProductSchema", () => {
    const res = createProductSchema.safeParse({
      title: "Tripod Kamera",
      categoryId: SAMPLE_CUID,
      description: "Tripod aluminium ringan untuk keperluan dokumentasi acara.",
      condition: "GOOD",
      pricePerDay: -1000,
      depositAmount: 0,
      location: "ITB Ganesha",
    });
    assert.equal(res.success, false);
  });

  it("enforces endAt after startAt in availabilityBlockSchema", () => {
    const invalid = availabilityBlockSchema.safeParse({
      startAt: "2026-12-25T00:00:00.000Z",
      endAt: "2026-12-24T00:00:00.000Z",
      reason: "Dipakai sendiri",
    });
    assert.equal(invalid.success, false);

    const valid = availabilityBlockSchema.safeParse({
      startAt: "2026-12-24T00:00:00.000Z",
      endAt: "2026-12-25T00:00:00.000Z",
      reason: "Perawatan rutin",
    });
    assert.equal(valid.success, true);
  });

  it("enforces valid date range in createBookingSchema", () => {
    const invalid = createBookingSchema.safeParse({
      productId: SAMPLE_CUID,
      startAt: "2026-12-22T00:00:00.000Z",
      endAt: "2026-12-20T00:00:00.000Z",
    });
    assert.equal(invalid.success, false);

    const valid = createBookingSchema.safeParse({
      productId: SAMPLE_CUID,
      startAt: "2026-12-20T00:00:00.000Z",
      endAt: "2026-12-22T00:00:00.000Z",
    });
    assert.equal(valid.success, true);
  });

  it("coerces searchSchema defaults properly", () => {
    const res = searchSchema.safeParse({ minPrice: "20000", sort: "price_asc" });
    assert.equal(res.success, true);
    if (res.success) {
      assert.equal(res.data.page, 1);
      assert.equal(res.data.limit, 12);
      assert.equal(res.data.minPrice, 20000);
      assert.equal(res.data.sort, "price_asc");
    }
  });

  it("validates bookingsQuerySchema with search, status, and date range", () => {
    const valid = bookingsQuerySchema.safeParse({
      role: "owner",
      q: "Sony",
      status: "CONFIRMED",
      startDate: "2026-12-01",
      endDate: "2026-12-10",
    });
    assert.equal(valid.success, true);

    const reversedDates = bookingsQuerySchema.safeParse({
      role: "owner",
      startDate: "2026-12-15",
      endDate: "2026-12-10",
    });
    assert.equal(reversedDates.success, false);
  });
});
