import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  geoReverseQuerySchema,
  geoSearchQuerySchema,
  nearbyUsersQuerySchema,
  updateOnboardingSchema,
  notificationIdSchema,
} from "../src/lib/validations";

describe("src/lib/validations (auth & profile)", () => {
  it("accepts valid registration payload with strong password", () => {
    const res = registerSchema.safeParse({
      name: "Budi Santoso",
      email: "budi@ui.ac.id",
      password: "Password123!",
      phone: "08123456789",
    });
    assert.equal(res.success, true);
  });

  it("rejects weak registration password without uppercase or digit", () => {
    const res = registerSchema.safeParse({
      name: "Budi Santoso",
      email: "budi@ui.ac.id",
      password: "passwordonly",
    });
    assert.equal(res.success, false);
  });

  it("validates login credentials presence and email format", () => {
    assert.equal(
      loginSchema.safeParse({ email: "budi@ui.ac.id", password: "x" }).success,
      true
    );
    assert.equal(
      loginSchema.safeParse({ email: "not-an-email", password: "x" }).success,
      false
    );
    assert.equal(
      loginSchema.safeParse({ email: "budi@ui.ac.id", password: "" }).success,
      false
    );
  });

  it("rejects out-of-range coordinates in updateProfileSchema", () => {
    const invalid = updateProfileSchema.safeParse({
      latitude: 120,
      longitude: 106.8,
    });
    assert.equal(invalid.success, false);

    const valid = updateProfileSchema.safeParse({
      name: "Budi Santoso",
      latitude: -6.36,
      longitude: 106.82,
    });
    assert.equal(valid.success, true);
  });

  it("validates geoReverseQuerySchema and geoSearchQuerySchema", () => {
    assert.equal(
      geoReverseQuerySchema.safeParse({ lat: -5.3821, lng: 105.2579 }).success,
      true
    );
    assert.equal(
      geoReverseQuerySchema.safeParse({ lat: -120, lng: 105.2579 }).success,
      false
    );
    assert.equal(
      geoSearchQuerySchema.safeParse({ q: "Bandar Lampung" }).success,
      true
    );
    assert.equal(
      geoSearchQuerySchema.safeParse({ q: "a" }).success,
      false
    );
  });

  it("validates nearbyUsersQuerySchema defaults and coordinate bounds", () => {
    const valid = nearbyUsersQuerySchema.safeParse({
      lat: "-6.3627",
      lng: "106.827",
      radiusKm: "10",
    });
    assert.equal(valid.success, true);

    const badLat = nearbyUsersQuerySchema.safeParse({
      lat: "100",
      lng: "106.827",
    });
    assert.equal(badLat.success, false);
  });

  it("validates updateOnboardingSchema boolean status", () => {
    assert.equal(updateOnboardingSchema.safeParse({ completed: true }).success, true);
    assert.equal(updateOnboardingSchema.safeParse({ completed: false }).success, true);
    assert.equal(updateOnboardingSchema.safeParse({ completed: "yes" }).success, false);
  });

  it("validates notificationIdSchema non-empty ID", () => {
    assert.equal(notificationIdSchema.safeParse("cmya12345abc").success, true);
    assert.equal(notificationIdSchema.safeParse("   ").success, false);
  });
});
