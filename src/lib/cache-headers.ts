/**
 * Builds a standards-compliant public Cache-Control header with stale-while-revalidate.
 */
export function buildPublicCacheHeader(
  sMaxAgeSeconds: number,
  staleWhileRevalidateSeconds: number
): string {
  const sMaxAge = Math.max(0, Math.floor(sMaxAgeSeconds));
  const swr = Math.max(0, Math.floor(staleWhileRevalidateSeconds));
  return `public, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}`;
}

export const CACHE_HEADERS = {
  categories: buildPublicCacheHeader(60, 300),
  universities: buildPublicCacheHeader(120, 600),
  universitiesWithSuggestions: buildPublicCacheHeader(30, 120),
} as const;
