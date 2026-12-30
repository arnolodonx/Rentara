import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  NOTIFICATIONS_UPDATED_EVENT,
  removeNotificationById,
} from "../src/lib/notifications-sync";

describe("src/lib/notifications-sync", () => {
  it("exports consistent notification sync event name", () => {
    assert.equal(NOTIFICATIONS_UPDATED_EVENT, "rentara:notifications-updated");
  });

  it("removes only the targeted notification ID without affecting siblings", () => {
    const sample = [
      { id: "n_1", title: "Booking Disetujui" },
      { id: "n_2", title: "Pesan Baru" },
      { id: "n_3", title: "Pembayaran Masuk" },
    ];

    const remaining = removeNotificationById(sample, "n_2");
    assert.equal(remaining.length, 2);
    assert.deepEqual(
      remaining.map((item) => item.id),
      ["n_1", "n_3"]
    );
  });

  it("returns full list untouched when deleted ID does not exist", () => {
    const sample = [{ id: "n_1", title: "Booking Disetujui" }];
    const remaining = removeNotificationById(sample, "n_unknown");
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].id, "n_1");
  });
});
