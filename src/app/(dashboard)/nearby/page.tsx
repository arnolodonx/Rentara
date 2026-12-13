"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Compass,
  LocateFixed,
  MapPin,
  Package,
  Save,
  Shield,
  SlidersHorizontal,
} from "lucide-react";
import { cn, formatRupiah } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/ui/user-avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonCard } from "@/components/ui/skeleton";
import { StartChatButton } from "@/components/messages/start-chat-button";
import { NearbyRadar } from "@/components/dashboard/nearby-radar";
import { useToast } from "@/components/ui/toast";

type NearbyProduct = {
  id: string;
  title: string;
  slug: string;
  pricePerDay: number;
};

type NearbyUser = {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  status: string;
  universityName: string | null;
  distanceKm: number;
  distanceLabel: string;
  bearingDeg: number;
  locationUpdatedAt: string | null;
  activeProductsCount: number;
  products: NearbyProduct[];
};

const RADIUS_OPTIONS: { label: string; value: string }[] = [
  { label: "5 km", value: "5" },
  { label: "10 km", value: "10" },
  { label: "25 km", value: "25" },
  { label: "100 km", value: "100" },
  { label: "Semua", value: "" },
];

const CAMPUS_PRESETS = [
  { label: "UI Depok", lat: -6.3627, lng: 106.827 },
  { label: "ITB Bandung", lat: -6.8915, lng: 107.6107 },
  { label: "UGM Yogyakarta", lat: -7.7714, lng: 110.3775 },
];

export default function NearbyPage() {
  const { toast } = useToast();

  const [users, setUsers] = useState<NearbyUser[]>([]);
  const [hasOrigin, setHasOrigin] = useState(false);
  const [origin, setOrigin] = useState<{
    latitude: number;
    longitude: number;
    source: "query" | "profile" | null;
  } | null>(null);

  const [radiusKm, setRadiusKm] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [customLat, setCustomLat] = useState("");
  const [customLng, setCustomLng] = useState("");
  const [activeCoords, setActiveCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );

  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [savingToProfile, setSavingToProfile] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const fetchNearby = useCallback(
    async (coords: { lat: number; lng: number } | null, targetRadius: string) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (coords) {
          params.set("lat", String(coords.lat));
          params.set("lng", String(coords.lng));
        }
        if (targetRadius) {
          params.set("radiusKm", targetRadius);
        }

        const res = await fetch(`/api/v1/users/nearby?${params.toString()}`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error?.message || "Gagal memuat pengguna sekitar.");
        }

        setHasOrigin(Boolean(json.data?.hasOrigin));
        setOrigin(json.data?.origin ?? null);
        setUsers(json.data?.users ?? []);
        if (json.data?.origin) {
          setCustomLat(String(json.data.origin.latitude));
          setCustomLng(String(json.data.origin.longitude));
        }
      } catch (err: unknown) {
        toast({
          type: "error",
          title: err instanceof Error ? err.message : "Gagal memuat pengguna sekitar.",
        });
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    fetchNearby(activeCoords, radiusKm);
  }, [fetchNearby, activeCoords, radiusKm]);

  function handleDetectGps() {
    if (!navigator.geolocation) {
      toast({
        type: "error",
        title: "Browser tidak mendukung GPS",
        description: "Gunakan input koordinat manual atau pilih area kampus.",
      });
      setManualOpen(true);
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setActiveCoords(coords);
        setCustomLat(String(coords.lat));
        setCustomLng(String(coords.lng));
        setLocating(false);
        toast({ type: "success", title: "Lokasi GPS Anda terdeteksi" });
      },
      (err) => {
        setLocating(false);
        setManualOpen(true);
        const msg =
          err.code === 1
            ? "Izin lokasi ditolak. Kamu tetap bisa memilih area kampus atau isi koordinat manual."
            : "Gagal mengambil lokasi GPS. Silakan pilih area kampus atau isi koordinat manual.";
        toast({ type: "error", title: "GPS tidak tersedia", description: msg });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function handleApplyManual(e: React.FormEvent) {
    e.preventDefault();
    const lat = Number(customLat);
    const lng = Number(customLng);
    if (
      !customLat.trim() ||
      !customLng.trim() ||
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      toast({
        type: "error",
        title: "Koordinat tidak valid",
        description: "Latitude harus -90..90 dan Longitude harus -180..180.",
      });
      return;
    }
    setActiveCoords({ lat, lng });
  }

  async function handleSaveOriginToProfile() {
    if (!origin) return;
    setSavingToProfile(true);
    try {
      const res = await fetch("/api/v1/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: origin.latitude,
          longitude: origin.longitude,
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error?.message || "Gagal menyimpan koordinat.");
      }
      setActiveCoords(null);
      toast({
        type: "success",
        title: "Koordinat disimpan ke profil",
        description: "Pengguna lain sekarang juga dapat melihat jarak Anda.",
      });
      fetchNearby(null, radiusKm);
    } catch (err: unknown) {
      toast({
        type: "error",
        title: err instanceof Error ? err.message : "Gagal menyimpan koordinat.",
      });
    } finally {
      setSavingToProfile(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-h2 text-text-primary flex items-center gap-2">
              <Compass className="h-6 w-6 text-brand-600" />
              Pengguna Sekitar Saya
            </h1>
            <p className="text-body text-text-secondary mt-1">
              Temukan mahasiswa terdekat di sekitar titik koordinat Anda untuk sewa-menyewa lebih cepat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              onClick={handleDetectGps}
              loading={locating}
            >
              <LocateFixed className="h-4 w-4" />
              Deteksi GPS
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setManualOpen((prev) => !prev)}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Atur Titik
            </Button>
          </div>
        </div>

        {/* Active Coordinate Info + Save Option */}
        {origin && (
          <div className="rounded-lg bg-brand-50/70 border border-brand-100 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-brand-900">
              <MapPin className="h-4 w-4 text-brand-600 shrink-0" />
              <span>
                Titik aktif:{" "}
                <span className="font-mono font-semibold">
                  {origin.latitude.toFixed(4)}, {origin.longitude.toFixed(4)}
                </span>{" "}
                ({origin.source === "profile" ? "dari Profil Anda" : "sementara"})
              </span>
            </div>
            {origin.source === "query" && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleSaveOriginToProfile}
                loading={savingToProfile}
              >
                <Save className="h-3.5 w-3.5 text-brand-600" />
                Simpan ke Profil Saya
              </Button>
            )}
          </div>
        )}

        {/* Manual / Preset Coordinates Panel */}
        {manualOpen && (
          <form
            onSubmit={handleApplyManual}
            className="rounded-lg border border-border bg-surface-secondary p-4 space-y-3 animate-fade-in"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-text-secondary">
                Pilih cepat area kampus:
              </span>
              {CAMPUS_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setCustomLat(String(preset.lat));
                    setCustomLng(String(preset.lng));
                    setActiveCoords({ lat: preset.lat, lng: preset.lng });
                  }}
                  className="px-2.5 py-1 rounded-md bg-white border border-border text-xs font-medium text-text-primary hover:border-brand-400 hover:text-brand-700 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <Input
                label="Latitude"
                type="number"
                step="any"
                value={customLat}
                onChange={(e) => setCustomLat(e.target.value)}
                placeholder="-6.362700"
              />
              <Input
                label="Longitude"
                type="number"
                step="any"
                value={customLng}
                onChange={(e) => setCustomLng(e.target.value)}
                placeholder="106.827000"
              />
              <Button type="submit" variant="primary">
                Terapkan Koordinat
              </Button>
            </div>
          </form>
        )}

        {/* Radius Filter */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-medium text-text-secondary mr-1">Radius:</span>
          {RADIUS_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => setRadiusKm(opt.value)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
                radiusKm === opt.value
                  ? "bg-brand-600 text-white"
                  : "bg-surface-tertiary text-text-secondary hover:text-text-primary"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : !hasOrigin ? (
        <div className="card p-6">
          <EmptyState
            icon={<LocateFixed className="h-12 w-12" strokeWidth={1.5} />}
            title="Titik Koordinat Belum Diatur"
            description="Aktifkan GPS atau atur koordinat lokasi di profil Anda untuk melihat pengguna Rentara terdekat."
            action={{ label: "Deteksi Lokasi GPS", onClick: handleDetectGps }}
          />
          <div className="text-center pb-4">
            <Link href="/profile" className="text-sm text-brand-600 hover:underline font-medium">
              Atau atur koordinat permanen di Profil Saya →
            </Link>
          </div>
        </div>
      ) : users.length === 0 ? (
        <div className="card p-6">
          <EmptyState
            icon={<Compass className="h-12 w-12" strokeWidth={1.5} />}
            title="Belum Ada Pengguna di Radius Ini"
            description="Coba perluas filter radius pencarian untuk menemukan pengguna terdekat lainnya."
            action={
              radiusKm !== ""
                ? { label: "Tampilkan Semua Jarak", onClick: () => setRadiusKm("") }
                : undefined
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Radar */}
          <div className="lg:col-span-4">
            <NearbyRadar
              users={users}
              selectedUserId={selectedUserId}
              onSelectUser={(id) => setSelectedUserId(id)}
            />
          </div>

          {/* Nearby Users List */}
          <div className="lg:col-span-8 space-y-3">
            {users.map((u, idx) => (
              <div
                key={u.id}
                onClick={() => setSelectedUserId(u.id)}
                className={cn(
                  "card p-4 sm:p-5 transition-all cursor-pointer",
                  selectedUserId === u.id
                    ? "border-brand-500 ring-1 ring-brand-200"
                    : "hover:shadow-card-hover"
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <UserAvatar src={u.avatarUrl} name={u.name} size="lg" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-text-primary">{u.name}</h3>
                        {idx === 0 && (
                          <span className="badge bg-brand-50 text-brand-700">
                            Terdekat
                          </span>
                        )}
                        {u.status === "ACTIVE" && (
                          <span className="badge-success">
                            <Shield className="h-3 w-3 mr-1" />
                            Terverifikasi
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary mt-1">
                        <span className="inline-flex items-center gap-1 font-semibold text-brand-700">
                          <MapPin className="h-3.5 w-3.5" />
                          {u.distanceLabel} dari Anda
                        </span>
                        {u.universityName && <span>· {u.universityName}</span>}
                        <span>· {u.activeProductsCount} barang aktif</span>
                      </div>

                      {u.bio && (
                        <p className="text-sm text-text-secondary mt-2 line-clamp-2">
                          {u.bio}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                    <StartChatButton recipientId={u.id} label="Chat" />
                  </div>
                </div>

                {/* User's available products preview */}
                {u.products.length > 0 && (
                  <div
                    className="mt-4 pt-3 border-t border-border flex flex-wrap gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {u.products.map((prod) => (
                      <Link
                        key={prod.id}
                        href={`/products/${prod.slug}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-secondary hover:bg-brand-50 border border-border hover:border-brand-200 text-xs transition-colors"
                      >
                        <Package className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                        <span className="font-medium text-text-primary truncate max-w-[180px]">
                          {prod.title}
                        </span>
                        <span className="text-brand-700 font-semibold">
                          {formatRupiah(prod.pricePerDay)}/hari
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
