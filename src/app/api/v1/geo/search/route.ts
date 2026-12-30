import { NextRequest } from "next/server";
import { requireAuth, successResponse, validationError } from "@/lib/api-utils";
import { isValidCoordinates, parseCoordinateString } from "@/lib/geo";
import {
  formatNominatimAddress,
  NOMINATIM_TIMEOUT_MS,
  NOMINATIM_USER_AGENT,
  searchKnownLocations,
} from "@/lib/location-label";
import { geoSearchQuerySchema } from "@/lib/validations";

interface GeoSearchResult {
  id: string;
  label: string;
  subtitle: string;
  lat: number;
  lng: number;
  source: "preset" | "nominatim";
}

export async function GET(request: NextRequest) {
  const { error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const parsed = geoSearchQuerySchema.safeParse({
    q: searchParams.get("q") ?? "",
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const query = parsed.data.q;
  const presetMatches: GeoSearchResult[] = searchKnownLocations(query).map(
    (loc) => ({
      id: `preset-${loc.id}`,
      label: loc.name,
      subtitle: loc.areaLabel,
      lat: loc.lat,
      lng: loc.lng,
      source: "preset",
    })
  );

  const remoteResults: GeoSearchResult[] = [];
  try {
    const nominatimUrl = new URL("https://nominatim.openstreetmap.org/search");
    nominatimUrl.searchParams.set("format", "jsonv2");
    nominatimUrl.searchParams.set("addressdetails", "1");
    nominatimUrl.searchParams.set("countrycodes", "id");
    nominatimUrl.searchParams.set("accept-language", "id");
    nominatimUrl.searchParams.set("limit", "5");
    nominatimUrl.searchParams.set("q", query);

    const res = await fetch(nominatimUrl.toString(), {
      headers: {
        "User-Agent": NOMINATIM_USER_AGENT,
      },
      signal: AbortSignal.timeout(NOMINATIM_TIMEOUT_MS),
      cache: "no-store",
    });

    if (res.ok) {
      const items = (await res.json()) as Array<{
        place_id?: number;
        lat?: string;
        lon?: string;
        name?: string;
        display_name?: string;
        address?: Record<string, string>;
      }>;

      for (const item of items) {
        const lat = parseCoordinateString(item.lat);
        const lng = parseCoordinateString(item.lon);
        if (lat === null || lng === null || !isValidCoordinates(lat, lng)) continue;

        const formatted =
          formatNominatimAddress(item.address, item.display_name) ||
          item.name ||
          "Lokasi Indonesia";
        const primary = item.name?.trim() || formatted.split(",")[0]?.trim() || formatted;

        remoteResults.push({
          id: `osm-${item.place_id ?? `${lat}-${lng}`}`,
          label: primary,
          subtitle: formatted,
          lat,
          lng,
          source: "nominatim",
        });
      }
    }
  } catch {
    // Graceful fallback using built-in campus presets only
  }

  const combined = [...presetMatches];
  for (const remote of remoteResults) {
    const duplicate = combined.some(
      (existing) =>
        existing.label.toLowerCase() === remote.label.toLowerCase() &&
        Math.abs(existing.lat - remote.lat) < 0.01 &&
        Math.abs(existing.lng - remote.lng) < 0.01
    );
    if (!duplicate) {
      combined.push(remote);
    }
  }

  return successResponse({ results: combined.slice(0, 8) });
}
