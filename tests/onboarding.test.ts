import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeTourCardPosition,
  formatOnboardingProgress,
  getOnboardingSteps,
} from "../src/lib/onboarding";

describe("src/lib/onboarding", () => {
  it("returns 5 sequential onboarding stages with expected titles", () => {
    const steps = getOnboardingSteps({ role: "USER", status: "ACTIVE" });
    assert.equal(steps.length, 5);
    assert.equal(steps[0].title, "Selamat Datang di Rentara!");
    assert.equal(steps[1].id, "dashboard");
    assert.equal(steps[2].id, "my-products");
    assert.equal(steps[3].id, "orders-rentals");
    assert.equal(steps[4].title, "Panduan Selesai!");
  });

  it("adapts guidance highlights for ADMIN and PENDING_VERIFICATION users", () => {
    const adminSteps = getOnboardingSteps({ role: "ADMIN", status: "ACTIVE" });
    assert.ok(
      adminSteps[1].highlights.some((h) => h.includes("Administrasi")),
      "Admin dashboard step should mention Administrasi menu"
    );

    const pendingSteps = getOnboardingSteps({
      role: "USER",
      status: "PENDING_VERIFICATION",
    });
    assert.ok(
      pendingSteps[1].highlights.some((h) => h.includes("KTM")),
      "Pending verification student should get KTM reminder"
    );
  });

  it("formats onboarding progress strings cleanly", () => {
    assert.equal(formatOnboardingProgress(0, 5), "1/5");
    assert.equal(formatOnboardingProgress(4, 5), "5/5");
  });

  it("positions popover cleanly inside desktop viewport and centers on mobile or null targets", () => {
    const centeredNull = computeTourCardPosition({
      targetRect: null,
      viewportWidth: 1280,
      viewportHeight: 800,
    });
    assert.equal(centeredNull.centered, true);

    const centeredMobile = computeTourCardPosition({
      targetRect: { top: 80, left: 20, width: 200, height: 60 },
      viewportWidth: 390,
      viewportHeight: 844,
    });
    assert.equal(centeredMobile.centered, true);
    assert.ok(centeredMobile.width <= 358);

    const sidebarTarget = computeTourCardPosition({
      targetRect: { top: 180, left: 32, width: 220, height: 42 },
      viewportWidth: 1280,
      viewportHeight: 800,
    });
    assert.equal(sidebarTarget.centered, false);
    assert.ok(sidebarTarget.left >= 268);
    assert.ok(sidebarTarget.left + sidebarTarget.width <= 1280 - 16);
  });
});
