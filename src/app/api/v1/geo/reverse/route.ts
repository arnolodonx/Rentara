import { NextRequest } from "next/server";
import { requireAuth, successResponse, validationError } from "@/lib/api-utils";
import {
  formatNominatimAddress,
  NOMINATIM_TIMEOUT_MS,
  NOMINATIM_USER_AGENT,
  resolveFallbackLocationLabel,
} from "@/lib/location-label";
import { geoReverseQuerySchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const { error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const parsed = geoReverseQuerySchema.safeParse({
    lat: searchParams.get("lat"),
    lng: searchParams.get("lng"),
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const { lat, lng } = parsed.data;
  const fallbackLabel = resolveFallbackLocationLabel(lat, lng);

  try {
    const nominatimUrl = new URL("https://nominatim.openstreetmap.org/reverse");
    nominatimUrl.searchParams.set("format", "jsonv2");
    nominatimUrl.searchParams.set("lat", String(lat));
    nominatimUrl.searchParams.set("lon", String(lng));
    nominatimUrl.searchParams.set("accept-language", "id");
    nominatimUrl.searchParams.set("zoom", "16");

    const res = await fetch(nominatimUrl.toString(), {
      headers: {
        "User-Agent": NOMINATIM_USER_AGENT,
      },
      signal: AbortSignal.timeout(NOMINATIM_TIMEOUT_MS),
      cache: "no-store",
    });

    if (res.ok) {
      const json = (await res.json()) as {
        address?: Record<string, string>;
        display_name?: string;
      };
      const formatted = formatNominatimAddress(json.address, json.display_name);
      if (formatted) {
        return successResponse({
          label: formatted,
          source: "nominatim",
        });
      }
    }
  } catch {
    // Graceful fallback when OpenStreetMap reverse-geocoding is unreachable
  }

  return successResponse({
    label: fallbackLabel,
    source: "fallback",
  });
}
