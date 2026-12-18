import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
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
});
