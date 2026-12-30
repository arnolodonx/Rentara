import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ACTIVE_BOOKING_STATUSES,
  TERMINAL_BOOKING_STATUSES,
  isActiveBookingStatus,
  isTerminalBookingStatus,
  canCancelBookingStatus,
} from "../src/lib/booking-rules";

describe("src/lib/booking-rules", () => {
  it("keeps active and terminal booking status sets strictly disjoint", () => {
    for (const status of ACTIVE_BOOKING_STATUSES) {
      assert.equal(TERMINAL_BOOKING_STATUSES.includes(status), false);
      assert.equal(isActiveBookingStatus(status), true);
      assert.equal(isTerminalBookingStatus(status), false);
    }
    for (const status of TERMINAL_BOOKING_STATUSES) {
      assert.equal(isTerminalBookingStatus(status), true);
      assert.equal(isActiveBookingStatus(status), false);
    }
  });

  it("allows cancellation only before handover", () => {
    assert.equal(canCancelBookingStatus("PENDING_OWNER"), true);
    assert.equal(canCancelBookingStatus("AWAITING_PAYMENT"), true);
    assert.equal(canCancelBookingStatus("CONFIRMED"), true);

    assert.equal(canCancelBookingStatus("READY_FOR_HANDOVER"), false);
    assert.equal(canCancelBookingStatus("ON_RENTAL"), false);
    assert.equal(canCancelBookingStatus("COMPLETED"), false);
    assert.equal(canCancelBookingStatus("CANCELLED"), false);
  });
});
