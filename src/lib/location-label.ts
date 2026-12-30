import { calculateDistanceKm } from "@/lib/geo";

export const NOMINATIM_USER_AGENT = "RentaraCampusMarketplace/1.0";
export const NOMINATIM_TIMEOUT_MS = 3500;

export interface KnownLocationPreset {
  id: string;
  name: string;
  areaLabel: string;
  city: string;
  province: string;
  lat: number;
  lng: number;
}

export const KNOWN_INDONESIAN_LOCATIONS: KnownLocationPreset[] = [
  {
    id: "teknokrat",
    name: "Universitas Teknokrat Indonesia",
    areaLabel: "Labuhan Ratu, Kedaton, Bandar Lampung, Lampung",
    city: "Bandar Lampung",
    province: "Lampung",
    lat: -5.3821,
    lng: 105.2579,
  },
  {
    id: "unila",
    name: "Universitas Lampung (Unila)",
    areaLabel: "Gedong Meneng, Rajabasa, Bandar Lampung, Lampung",
    city: "Bandar Lampung",
    province: "Lampung",
    lat: -5.3646,
    lng: 105.2435,
  },
  {
    id: "itera",
    name: "Institut Teknologi Sumatera (ITERA)",
    areaLabel: "Way Huwi, Lampung Selatan, Lampung",
    city: "Lampung Selatan",
    province: "Lampung",
    lat: -5.3583,
    lng: 105.3148,
  },
  {
    id: "ui-depok",
    name: "Universitas Indonesia (UI)",
    areaLabel: "Pondok Cina, Beji, Kota Depok, Jawa Barat",
    city: "Kota Depok",
    province: "Jawa Barat",
    lat: -6.3627,
    lng: 106.827,
  },
  {
    id: "itb-bandung",
    name: "Institut Teknologi Bandung (ITB)",
    areaLabel: "Lebak Siliwangi, Coblong, Kota Bandung, Jawa Barat",
    city: "Kota Bandung",
    province: "Jawa Barat",
    lat: -6.8915,
    lng: 107.6107,
  },
  {
    id: "ugm-yogya",
    name: "Universitas Gadjah Mada (UGM)",
    areaLabel: "Bulaksumur, Depok, Sleman, DI Yogyakarta",
    city: "Sleman",
    province: "DI Yogyakarta",
    lat: -7.7714,
    lng: 110.3775,
  },
  {
    id: "its-surabaya",
    name: "Institut Teknologi Sepuluh Nopember (ITS)",
    areaLabel: "Keputih, Sukolilo, Kota Surabaya, Jawa Timur",
    city: "Kota Surabaya",
    province: "Jawa Timur",
    lat: -7.2823,
    lng: 112.7949,
  },
  {
    id: "ub-malang",
    name: "Universitas Brawijaya (UB)",
    areaLabel: "Ketawanggede, Lowokwaru, Kota Malang, Jawa Timur",
    city: "Kota Malang",
    province: "Jawa Timur",
    lat: -7.9526,
    lng: 112.6137,
  },
  {
    id: "undip-semarang",
    name: "Universitas Diponegoro (Undip)",
    areaLabel: "Tembalang, Kota Semarang, Jawa Tengah",
    city: "Kota Semarang",
    province: "Jawa Tengah",
    lat: -7.0504,
    lng: 110.4381,
  },
  {
    id: "unpad-jatinangor",
    name: "Universitas Padjadjaran (Unpad)",
    areaLabel: "Hegarmanah, Jatinangor, Sumedang, Jawa Barat",
    city: "Sumedang",
    province: "Jawa Barat",
    lat: -6.9261,
    lng: 107.7747,
  },
  {
    id: "usu-medan",
    name: "Universitas Sumatera Utara (USU)",
    areaLabel: "Padang Bulan, Medan Baru, Kota Medan, Sumatera Utara",
    city: "Kota Medan",
    province: "Sumatera Utara",
    lat: 3.5629,
    lng: 98.6563,
  },
  {
    id: "unhas-makassar",
    name: "Universitas Hasanuddin (Unhas)",
    areaLabel: "Tamalanrea Indah, Tamalanrea, Kota Makassar, Sulawesi Selatan",
    city: "Kota Makassar",
    province: "Sulawesi Selatan",
    lat: -5.1319,
    lng: 119.4884,
  },
];

export interface NominatimAddressFields {
  amenity?: string;
  building?: string;
  university?: string;
  road?: string;
  neighbourhood?: string;
  hamlet?: string;
  suburb?: string;
  village?: string;
  city_district?: string;
  town?: string;
  city?: string;
  municipality?: string;
  county?: string;
  regency?: string;
  state_district?: string;
  state?: string;
  country?: string;
}

/**
 * Formats an OpenStreetMap Nominatim address object into a clean, readable
 * Indonesian location label without exposing raw coordinates.
 */
export function formatNominatimAddress(
  address?: NominatimAddressFields | null,
  displayName?: string | null
): string | null {
  if (address) {
    const rawParts = [
      address.amenity || address.university || address.building || address.road,
      address.village || address.suburb || address.neighbourhood || address.hamlet,
      address.city_district || address.town,
      address.city || address.municipality || address.regency || address.county,
      address.state,
    ];

    const uniqueParts: string[] = [];
    for (const part of rawParts) {
      const cleaned = part?.trim();
      if (!cleaned) continue;
      if (uniqueParts.some((existing) => existing.toLowerCase() === cleaned.toLowerCase())) {
        continue;
      }
      uniqueParts.push(cleaned);
      if (uniqueParts.length >= 4) break;
    }

    if (uniqueParts.length > 0) {
      return uniqueParts.join(", ");
    }
  }

  if (displayName) {
    const cleanedTokens = displayName
      .split(",")
      .map((token) => token.trim())
      .filter((token) => token.length > 0 && !/^\d{5}$/.test(token))
      .slice(0, 4);
    if (cleanedTokens.length > 0) {
      return cleanedTokens.join(", ");
    }
  }

  return null;
}

/**
 * Resolves a friendly nearby Indonesian area or campus description when reverse geocoding
 * is unavailable, avoiding raw numeric coordinate strings.
 */
export function resolveFallbackLocationLabel(lat: number, lng: number): string {
  let closest: KnownLocationPreset | null = null;
  let closestDistance = Infinity;

  for (const preset of KNOWN_INDONESIAN_LOCATIONS) {
    const dist = calculateDistanceKm(lat, lng, preset.lat, preset.lng);
    if (dist < closestDistance) {
      closestDistance = dist;
      closest = preset;
    }
  }

  if (closest && closestDistance <= 4) {
    return `Sekitar ${closest.name}, ${closest.city}`;
  }
  if (closest && closestDistance <= 30) {
    return `Area ${closest.city}, ${closest.province}`;
  }

  return "Lokasi Anda Telah Tersimpan";
}

/**
 * Searches built-in campus and city presets matching a user query.
 */
export function searchKnownLocations(query: string): KnownLocationPreset[] {
  const q = query.trim().toLowerCase();
  if (!q) return KNOWN_INDONESIAN_LOCATIONS.slice(0, 6);

  return KNOWN_INDONESIAN_LOCATIONS.filter(
    (loc) =>
      loc.name.toLowerCase().includes(q) ||
      loc.areaLabel.toLowerCase().includes(q) ||
      loc.city.toLowerCase().includes(q) ||
      loc.province.toLowerCase().includes(q)
  );
}
