import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildBookingsWhereClause,
  isValidFilterDateRange,
  OWNER_BOOKING_TABS,
  parseJakartaDateBounds,
  summarizeBookingTabCounts,
} from "../src/lib/booking-filters";

describe("src/lib/booking-filters", () => {
  it("exposes aligned status tabs and dropdown labels", () => {
    assert.deepEqual(
      OWNER_BOOKING_TABS.map((t) => t.filterLabel),
      ["Semua Status", "Menunggu", "Aktif", "Selesai"]
    );
  });

  it("parses Asia/Jakarta inclusive start and end day boundaries", () => {
    const { startBound, endBound } = parseJakartaDateBounds(
      "2026-12-10",
      "2026-12-15"
    );
    assert.ok(startBound instanceof Date);
    assert.ok(endBound instanceof Date);
    assert.equal(startBound.toISOString(), "2026-12-09T17:00:00.000Z");
    assert.equal(endBound.toISOString(), "2026-12-15T16:59:59.999Z");
  });

  it("validates chronological date ranges", () => {
    assert.equal(isValidFilterDateRange("2026-12-01", "2026-12-10"), true);
    assert.equal(isValidFilterDateRange("2026-12-10", "2026-12-10"), true);
    assert.equal(isValidFilterDateRange("2026-12-15", "2026-12-10"), false);
  });

  it("combines owner filter, status, keyword search, and date overlap into Prisma where clause", () => {
    const where = buildBookingsWhereClause("user_1", "owner", {
      q: "Sony",
      status: "CONFIRMED",
      startDate: "2026-12-10",
      endDate: "2026-12-15",
    });

    assert.ok(Array.isArray(where.AND));
    assert.equal(where.AND.length, 4);
    assert.deepEqual(where.AND[0], { ownerId: "user_1" });
    assert.deepEqual(where.AND[1], { status: "CONFIRMED" });
  });

  it("summarizes grouped booking statuses into Semua, Menunggu, Aktif, and Selesai counts", () => {
    const counts = summarizeBookingTabCounts([
      { status: "PENDING_OWNER", _count: { _all: 2 } },
      { status: "CONFIRMED", _count: { _all: 3 } },
      { status: "COMPLETED", _count: { _all: 5 } },
      { status: "CANCELLED", _count: { _all: 1 } },
    ]);

    assert.deepEqual(counts, {
      ALL: 11,
      PENDING_OWNER: 2,
      CONFIRMED: 3,
      COMPLETED: 5,
    });
  });
});
