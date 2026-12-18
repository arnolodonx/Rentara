import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  simulatePaymentSchema,
  returnInspectionSchema,
  createDisputeSchema,
  createReviewSchema,
  depositSettlementSchema,
} from "../src/lib/validations";

const SAMPLE_CUID_1 = "cm00000000000000000000001";
const SAMPLE_CUID_2 = "cm00000000000000000000002";

describe("src/lib/validations (payments, deposits, disputes & reviews)", () => {
  it("defaults simulatePaymentSchema outcome to SUCCESS", () => {
    const res = simulatePaymentSchema.safeParse({});
    assert.equal(res.success, true);
    if (res.success) {
      assert.equal(res.data.outcome, "SUCCESS");
    }

    const failed = simulatePaymentSchema.safeParse({
      outcome: "FAILED",
      reason: "Simulasi saldo kurang",
    });
    assert.equal(failed.success, true);
  });

  it("validates returnInspectionSchema boolean and notes", () => {
    assert.equal(
      returnInspectionSchema.safeParse({
        damageFound: true,
        damageNotes: "Lensa tergores ringan",
      }).success,
      true
    );
  });

  it("requires descriptive dispute reason and description", () => {
    assert.equal(
      createDisputeSchema.safeParse({
        reason: "Barang rusak",
        description: "Barang kembali tidak menyala saat dicek bersama.",
      }).success,
      true
    );
    assert.equal(
      createDisputeSchema.safeParse({
        reason: "a",
        description: "pendek",
      }).success,
      false
    );
  });

  it("restricts review ratings between 1 and 5", () => {
    assert.equal(
      createReviewSchema.safeParse({
        bookingId: SAMPLE_CUID_1,
        targetId: SAMPLE_CUID_2,
        rating: 5,
        comment: "Pemilik ramah dan barang bersih.",
      }).success,
      true
    );
    assert.equal(
      createReviewSchema.safeParse({
        bookingId: SAMPLE_CUID_1,
        targetId: SAMPLE_CUID_2,
        rating: 6,
      }).success,
      false
    );
  });

  it("requires amount and reason when deducting simulated deposit", () => {
    assert.equal(
      depositSettlementSchema.safeParse({ action: "RELEASE" }).success,
      true
    );
    assert.equal(
      depositSettlementSchema.safeParse({ action: "DEDUCT", deductedAmount: 0 }).success,
      false
    );
    assert.equal(
      depositSettlementSchema.safeParse({
        action: "DEDUCT",
        deductedAmount: 50000,
        reason: "Penggantian tutup lensa yang hilang",
      }).success,
      true
    );
  });
});
