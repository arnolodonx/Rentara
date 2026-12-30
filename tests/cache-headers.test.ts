import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildPublicCacheHeader, CACHE_HEADERS } from "../src/lib/cache-headers";

describe("src/lib/cache-headers", () => {
  it("formats public Cache-Control header with integer seconds", () => {
    assert.equal(
      buildPublicCacheHeader(60.9, 300.2),
      "public, s-maxage=60, stale-while-revalidate=300"
    );
  });

  it("clamps negative cache durations to zero", () => {
    assert.equal(
      buildPublicCacheHeader(-10, -5),
      "public, s-maxage=0, stale-while-revalidate=0"
    );
  });

  it("exposes preset cache headers for semi-static public APIs", () => {
    assert.match(CACHE_HEADERS.categories, /^public, s-maxage=\d+, stale-while-revalidate=\d+$/);
    assert.match(CACHE_HEADERS.universities, /^public, s-maxage=\d+, stale-while-revalidate=\d+$/);
    assert.match(CACHE_HEADERS.universitiesWithSuggestions, /^public, s-maxage=\d+, stale-while-revalidate=\d+$/);
  });
});
