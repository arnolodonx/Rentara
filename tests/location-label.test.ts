import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatNominatimAddress,
  resolveFallbackLocationLabel,
  searchKnownLocations,
} from "../src/lib/location-label";

describe("src/lib/location-label", () => {
  it("formats Nominatim address fields into readable Indonesian place label", () => {
    const label = formatNominatimAddress({
      road: "Jl. ZA. Pagar Alam",
      suburb: "Labuhan Ratu",
      city_district: "Kedaton",
      city: "Bandar Lampung",
      state: "Lampung",
    });

    assert.equal(label, "Jl. ZA. Pagar Alam, Labuhan Ratu, Kedaton, Bandar Lampung");
  });

  it("deduplicates identical address segments and falls back to displayName cleanly", () => {
    const deduped = formatNominatimAddress({
      suburb: "Depok",
      city_district: "Depok",
      city: "Kota Depok",
      state: "Jawa Barat",
    });
    assert.equal(deduped, "Depok, Kota Depok, Jawa Barat");

    const fromDisplay = formatNominatimAddress(
      undefined,
      "Kampus UI, Pondok Cina, Beji, Depok, 16424, Indonesia"
    );
    assert.equal(fromDisplay, "Kampus UI, Pondok Cina, Beji, Depok");
  });

  it("resolves human-readable fallback areas without returning raw coordinates", () => {
    const nearTeknokrat = resolveFallbackLocationLabel(-5.3821, 105.2579);
    assert.match(nearTeknokrat, /Universitas Teknokrat Indonesia/);
    assert.doesNotMatch(nearTeknokrat, /\d+\.\d{3,}/);

    const unknownOcean = resolveFallbackLocationLabel(0.1, 125.5);
    assert.equal(unknownOcean, "Lokasi Anda Telah Tersimpan");
  });

  it("searches Indonesian campus presets case-insensitively", () => {
    const results = searchKnownLocations("teknokrat");
    assert.ok(results.length >= 1);
    assert.equal(results[0].id, "teknokrat");
  });
});
