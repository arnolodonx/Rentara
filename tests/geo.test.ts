import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateDistanceKm,
  calculateBearingDeg,
  formatDistance,
} from "../src/lib/geo";

describe("src/lib/geo", () => {
  it("returns 0 km for identical coordinates", () => {
    const dist = calculateDistanceKm(-6.3627, 106.827, -6.3627, 106.827);
    assert.equal(dist, 0);
  });

  it("computes approximate distance between UI Depok and ITB Bandung", () => {
    // UI Depok (-6.3627, 106.8270) -> ITB Bandung (-6.8915, 107.6107)
    const dist = calculateDistanceKm(-6.3627, 106.827, -6.8915, 107.6107);
    assert.ok(dist > 95 && dist < 120, `Expected ~104km, got ${dist}`);
  });

  it("computes cardinal bearings within [0, 360)", () => {
    const north = calculateBearingDeg(-6.4, 106.8, -6.3, 106.8);
    assert.ok(north >= 0 && north < 5);

    const east = calculateBearingDeg(-6.4, 106.8, -6.4, 106.9);
    assert.ok(east > 85 && east < 95);
  });

  it("formats short distances in meters and longer distances in km", () => {
    assert.equal(formatDistance(0.45), "450 m");
    assert.equal(formatDistance(3.46), "3.5 km");
  });
});
