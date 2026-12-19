"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  LocateFixed,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Search,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import {
  KNOWN_INDONESIAN_LOCATIONS,
  resolveFallbackLocationLabel,
} from "@/lib/location-label";
import {
  clampZoom,
  getVisibleOsmTiles,
  latLngToViewportPixel,
  latLngToWorldPoint,
  TILE_SIZE,
  viewportPixelToLatLng,
  worldPointToLatLng,
} from "@/lib/map-tiles";

interface GeoSearchOption {
  id: string;
  label: string;
  subtitle: string;
  lat: number;
  lng: number;
}

interface LocationPickerModalProps {
  open: boolean;
  onClose: () => void;
  initialLat?: number | null;
  initialLng?: number | null;
  initialLabel?: string | null;
  saving?: boolean;
  onConfirmLocation: (location: {
    lat: number;
    lng: number;
    label: string;
  }) => Promise<void> | void;
}

const DEFAULT_CENTER = { lat: -5.3821, lng: 105.2579 };

export function LocationPickerModal({
  open,
  onClose,
  initialLat,
  initialLng,
  initialLabel,
  saving = false,
  onConfirmLocation,
}: LocationPickerModalProps) {
  const hasInitialCoords =
    typeof initialLat === "number" &&
    typeof initialLng === "number" &&
    !Number.isNaN(initialLat) &&
    !Number.isNaN(initialLng);

  const [center, setCenter] = useState<{ lat: number; lng: number }>(
    hasInitialCoords
      ? { lat: initialLat!, lng: initialLng! }
      : DEFAULT_CENTER
  );
  const [selected, setSelected] = useState<{ lat: number; lng: number }>(
    hasInitialCoords
      ? { lat: initialLat!, lng: initialLng! }
      : DEFAULT_CENTER
  );
  const [zoom, setZoom] = useState<number>(hasInitialCoords ? 15 : 13);
  const [resolvedLabel, setResolvedLabel] = useState<string>(
    initialLabel || resolveFallbackLocationLabel(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng)
  );
  const [resolvingLabel, setResolvingLabel] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<GeoSearchOption[]>([]);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 620, height: 320 });

  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originCenter: { lat: number; lng: number };
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    originCenter: DEFAULT_CENTER,
    moved: false,
  });

  // Sync state when modal opens
  useEffect(() => {
    if (!open) return;
    const startCoords =
      typeof initialLat === "number" &&
      typeof initialLng === "number" &&
      !Number.isNaN(initialLat) &&
      !Number.isNaN(initialLng)
        ? { lat: initialLat, lng: initialLng }
        : DEFAULT_CENTER;

    setCenter(startCoords);
    setSelected(startCoords);
    setZoom(typeof initialLat === "number" ? 15 : 13);
    setResolvedLabel(
      initialLabel ||
        resolveFallbackLocationLabel(startCoords.lat, startCoords.lng)
    );
    setSearchQuery("");
    setSearchResults([]);
    setGpsError(null);
  }, [open, initialLat, initialLng, initialLabel]);

  // Measure actual viewport size responsively
  useEffect(() => {
    if (!open) return;
    const el = viewportRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [open]);

  const fetchReadableLabel = useCallback(async (lat: number, lng: number) => {
    setResolvingLabel(true);
    const fallback = resolveFallbackLocationLabel(lat, lng);
    try {
      const res = await fetch(
        `/api/v1/geo/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
      );
      if (res.ok) {
        const json = await res.json();
        if (json?.data?.label) {
          setResolvedLabel(json.data.label);
          return;
        }
      }
      setResolvedLabel(fallback);
    } catch {
      setResolvedLabel(fallback);
    } finally {
      setResolvingLabel(false);
    }
  }, []);

  const pickCoordinates = useCallback(
    (lat: number, lng: number, options?: { recenter?: boolean; zoom?: number; label?: string }) => {
      const next = {
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
      };
      setSelected(next);
      if (options?.recenter) {
        setCenter(next);
      }
      if (typeof options?.zoom === "number") {
        setZoom(clampZoom(options.zoom));
      }
      if (options?.label) {
        setResolvedLabel(options.label);
      } else {
        fetchReadableLabel(next.lat, next.lng);
      }
    },
    [fetchReadableLabel]
  );

  async function handleSearchSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const res = await fetch(
        `/api/v1/geo/search?q=${encodeURIComponent(trimmed)}`
      );
      const json = await res.json();
      if (res.ok && Array.isArray(json?.data?.results)) {
        setSearchResults(json.data.results);
      } else {
        setSearchResults([]);
      }
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }

  function handleDetectGpsInModal() {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError(
        "Perangkat atau browser ini belum mendukung deteksi GPS otomatis. Silakan geser peta dan ketuk langsung lokasi Anda."
      );
      return;
    }

    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        pickCoordinates(pos.coords.latitude, pos.coords.longitude, {
          recenter: true,
          zoom: 16,
        });
      },
      (err) => {
        setLocatingGps(false);
        if (err.code === 1) {
          setGpsError(
            "Izin lokasi GPS belum diberikan. Anda tetap dapat mencari alamat di kolom pencarian atau mengetuk titik lokasi langsung di peta."
          );
        } else {
          setGpsError(
            "Lokasi GPS belum dapat dideteksi saat ini. Silakan pilih titik lokasi secara manual di peta."
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("[data-map-control='true']")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originCenter: center,
      moved: false,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;

    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragStateRef.current.moved = true;
    }
    if (!dragStateRef.current.moved) return;

    const originWorld = latLngToWorldPoint(
      dragStateRef.current.originCenter.lat,
      dragStateRef.current.originCenter.lng,
      zoom
    );
    const nextCenter = worldPointToLatLng(
      originWorld.x - dx,
      originWorld.y - dy,
      zoom
    );
    setCenter(nextCenter);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragStateRef.current.active) return;
    const wasMoved = dragStateRef.current.moved;
    dragStateRef.current.active = false;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (!wasMoved) {
      const rect = e.currentTarget.getBoundingClientRect();
      const pixelX = e.clientX - rect.left;
      const pixelY = e.clientY - rect.top;
      const clicked = viewportPixelToLatLng({
        pixelX,
        pixelY,
        viewportWidth: rect.width,
        viewportHeight: rect.height,
        centerLat: center.lat,
        centerLng: center.lng,
        zoom,
      });
      pickCoordinates(clicked.lat, clicked.lng);
    }
  }

  const tiles = useMemo(
    () =>
      getVisibleOsmTiles({
        centerLat: center.lat,
        centerLng: center.lng,
        zoom,
        viewportWidth: viewportSize.width,
        viewportHeight: viewportSize.height,
      }),
    [center.lat, center.lng, zoom, viewportSize.width, viewportSize.height]
  );

  const markerPixel = useMemo(
    () =>
      latLngToViewportPixel({
        lat: selected.lat,
        lng: selected.lng,
        viewportWidth: viewportSize.width,
        viewportHeight: viewportSize.height,
        centerLat: center.lat,
        centerLng: center.lng,
        zoom,
      }),
    [
      selected.lat,
      selected.lng,
      center.lat,
      center.lng,
      zoom,
      viewportSize.width,
      viewportSize.height,
    ]
  );

  return (
    <Modal open={open} onClose={onClose} title="Pilih Lokasi di Peta" size="lg">
      <div className="space-y-4">
        <p className="text-caption text-text-secondary">
          Cari alamat atau nama kampus, lalu geser peta dan ketuk langsung titik lokasi Anda.
        </p>

        {/* Search box */}
        <div className="relative">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-text-tertiary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSearchSubmit();
                  }
                }}
                placeholder="Cari kampus, kelurahan, atau kota (mis. Teknokrat, Bandar Lampung)..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => handleSearchSubmit()}
              loading={searching}
            >
              Cari
            </Button>
          </div>

          {searchResults.length > 0 && (
            <ul
              role="listbox"
              aria-label="Hasil pencarian lokasi"
              className="mt-1.5 max-h-44 overflow-y-auto rounded-lg border border-border bg-white shadow-modal divide-y divide-border z-30"
            >
              {searchResults.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      pickCoordinates(item.lat, item.lng, {
                        recenter: true,
                        zoom: 15,
                        label: item.subtitle,
                      });
                      setSearchResults([]);
                      setSearchQuery(item.label);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-brand-50/60 transition-colors flex items-start gap-2.5"
                  >
                    <MapPin className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary truncate">
                        {item.label}
                      </p>
                      <p className="text-xs text-text-secondary truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Quick campus chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-text-tertiary mr-1">Area populer:</span>
          {KNOWN_INDONESIAN_LOCATIONS.slice(0, 5).map((campus) => (
            <button
              key={campus.id}
              type="button"
              onClick={() =>
                pickCoordinates(campus.lat, campus.lng, {
                  recenter: true,
                  zoom: 15,
                  label: campus.areaLabel,
                })
              }
              className="px-2.5 py-1 rounded-full text-xs font-medium bg-surface-secondary hover:bg-brand-50 text-text-secondary hover:text-brand-700 border border-border transition-colors"
            >
              {campus.city} · {campus.name.split(" (")[0].replace("Universitas ", "Univ. ").replace("Institut Teknologi ", "IT ")}
            </button>
          ))}
        </div>

        {gpsError && (
          <div
            role="alert"
            className="rounded-lg border border-status-warning-border bg-status-warning-bg px-3.5 py-2.5 text-xs text-text-primary"
          >
            {gpsError}
          </div>
        )}

        {/* Interactive OSM Tile Map */}
        <div
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          role="application"
          aria-label="Peta interaktif pemilihan lokasi"
          className="relative w-full h-[270px] sm:h-[330px] rounded-xl border border-border overflow-hidden select-none touch-none cursor-crosshair bg-brand-50/40"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(37,99,235,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(37,99,235,0.06) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        >
          {/* Map tiles */}
          {tiles.map((tile) => (
            <img
              key={`${tile.z}-${tile.x}-${tile.y}`}
              src={tile.url}
              alt=""
              draggable={false}
              referrerPolicy="no-referrer"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallbackApplied) {
                  img.dataset.fallbackApplied = "true";
                  img.src = tile.fallbackUrl;
                } else {
                  img.style.display = "none";
                }
              }}
              style={{
                position: "absolute",
                width: `${TILE_SIZE}px`,
                height: `${TILE_SIZE}px`,
                left: `${tile.left}px`,
                top: `${tile.top}px`,
              }}
              className="pointer-events-none select-none max-w-none"
            />
          ))}

          {/* Selected Pin Marker */}
          {markerPixel.x >= -24 &&
            markerPixel.x <= viewportSize.width + 24 &&
            markerPixel.y >= -24 &&
            markerPixel.y <= viewportSize.height + 24 && (
              <div
                style={{
                  left: `${markerPixel.x}px`,
                  top: `${markerPixel.y}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-full pointer-events-none z-20 flex flex-col items-center"
              >
                <span className="mb-1 px-2 py-0.5 rounded-full bg-brand-700 text-white text-[11px] font-medium shadow-sm whitespace-nowrap">
                  Lokasi Anda
                </span>
                <div className="relative flex items-center justify-center">
                  <span className="absolute w-7 h-7 rounded-full bg-brand-500/25 animate-ping" />
                  <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-md ring-2 ring-white">
                    <MapPin className="h-4 w-4" />
                  </div>
                </div>
              </div>
            )}

          {/* Top-right GPS center button */}
          <div
            data-map-control="true"
            className="absolute top-3 right-3 z-30 flex flex-col gap-2"
          >
            <button
              type="button"
              onClick={handleDetectGpsInModal}
              disabled={locatingGps}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-xs font-medium text-brand-700 border border-border shadow-sm transition-colors disabled:opacity-60"
              title="Pusatkan peta ke lokasi GPS saya"
            >
              {locatingGps ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LocateFixed className="h-3.5 w-3.5" />
              )}
              Gunakan Lokasi Saya
            </button>
          </div>

          {/* Bottom-left Zoom Controls */}
          <div
            data-map-control="true"
            className="absolute bottom-3 left-3 z-30 flex flex-col rounded-lg border border-border bg-white/95 shadow-sm overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z + 1))}
              className="p-2 hover:bg-surface-secondary text-text-primary border-b border-border transition-colors"
              aria-label="Perbesar peta"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z - 1))}
              className="p-2 hover:bg-surface-secondary text-text-primary transition-colors"
              aria-label="Perkecil peta"
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>

          {/* Map helper + attribution */}
          <div className="absolute bottom-3 right-3 z-20 px-2 py-0.5 rounded bg-white/90 text-[10px] text-text-tertiary border border-border/60 pointer-events-none">
            Ketuk peta untuk memindahkan pin · © OpenStreetMap · © CARTO
          </div>
        </div>

        {/* Selected Readable Location Preview */}
        <div className="rounded-lg border border-brand-200 bg-brand-50/70 px-3.5 py-2.5 flex items-start gap-2.5">
          <MapPin className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-brand-900">
              Lokasi yang dipilih
            </p>
            <p className="text-sm text-text-primary font-medium truncate">
              {resolvingLabel ? "Mendeteksi nama lokasi..." : resolvedLabel}
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={saving}
          >
            Batal
          </Button>
          <Button
            type="button"
            loading={saving}
            onClick={() =>
              onConfirmLocation({
                lat: selected.lat,
                lng: selected.lng,
                label: resolvedLabel,
              })
            }
          >
            <Check className="h-4 w-4" />
            Simpan Lokasi
          </Button>
        </div>
      </div>
    </Modal>
  );
}
