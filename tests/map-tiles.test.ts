import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  clampLatitude,
  clampZoom,
  getVisibleOsmTiles,
  latLngToViewportPixel,
  latLngToWorldPoint,
  normalizeLongitude,
  viewportPixelToLatLng,
  worldPointToLatLng,
} from "../src/lib/map-tiles";

describe("src/lib/map-tiles", () => {
  it("clamps latitude and zoom and normalizes longitude cleanly", () => {
    assert.equal(clampLatitude(95), 85.05112878);
    assert.equal(clampLatitude(-95), -85.05112878);
    assert.equal(clampZoom(2), 4);
    assert.equal(clampZoom(22), 18);
    assert.equal(normalizeLongitude(190), -170);
    assert.equal(normalizeLongitude(-190), 170);
  });

  it("round-trips geographic coordinates through Web Mercator world points", () => {
    const lat = -5.3821;
    const lng = 105.2579;
    const world = latLngToWorldPoint(lat, lng, 15);
    const decoded = worldPointToLatLng(world.x, world.y, 15);

    assert.ok(Math.abs(decoded.lat - lat) < 1e-6);
    assert.ok(Math.abs(decoded.lng - lng) < 1e-6);
  });

  it("maps viewport center pixel back to center coordinates", () => {
    const centerLat = -6.3627;
    const centerLng = 106.827;
    const picked = viewportPixelToLatLng({
      pixelX: 300,
      pixelY: 180,
      viewportWidth: 600,
      viewportHeight: 360,
      centerLat,
      centerLng,
      zoom: 15,
    });
    const pixel = latLngToViewportPixel({
      lat: picked.lat,
      lng: picked.lng,
      viewportWidth: 600,
      viewportHeight: 360,
      centerLat,
      centerLng,
      zoom: 15,
    });

    assert.ok(Math.abs(picked.lat - centerLat) < 1e-6);
    assert.ok(Math.abs(picked.lng - centerLng) < 1e-6);
    assert.ok(Math.abs(pixel.x - 300) < 0.01);
    assert.ok(Math.abs(pixel.y - 180) < 0.01);
  });

  it("generates street map tiles covering the viewport", () => {
    const tiles = getVisibleOsmTiles({
      centerLat: -5.3821,
      centerLng: 105.2579,
      zoom: 15,
      viewportWidth: 640,
      viewportHeight: 360,
    });

    assert.ok(tiles.length >= 4);
    assert.ok(
      tiles.every(
        (tile) =>
          tile.url.startsWith("https://tile.openstreetmap.org/15/") &&
          tile.fallbackUrl.startsWith("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/15/")
      )
    );
  });

  it("rounds fractional zoom levels and preserves in-range longitudes", () => {
    assert.equal(clampZoom(14.6), 15);
    assert.equal(clampZoom(14.2), 14);
    assert.equal(normalizeLongitude(105.2579), 105.2579);
    assert.equal(normalizeLongitude(-180), -180);
    assert.equal(normalizeLongitude(180), 180);
  });
});
