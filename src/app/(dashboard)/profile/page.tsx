"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/modal";
import { UserAvatar } from "@/components/ui/user-avatar";
import { VerificationSection } from "@/components/profile/verification-section";
import { useToast } from "@/components/ui/toast";
import Link from "next/link";
import { Shield, Mail, MapPin, LocateFixed, Compass, Camera, Upload, Trash2, Check, X, GraduationCap } from "lucide-react";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function ProfilePage() {
  const { update } = useSession();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarDeleting, setAvatarDeleting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [universities, setUniversities] = useState<{ id: string; name: string }[]>([]);
  const [uniDropdownOpen, setUniDropdownOpen] = useState(false);
  const [highlightedUniIdx, setHighlightedUniIdx] = useState(-1);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    universityName: "",
    studentId: "",
    latitude: "",
    longitude: "",
    bio: "",
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const cameraTriggerRef = useRef<HTMLButtonElement>(null);
  const uniWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      const [meRes, uniRes] = await Promise.all([
        fetch("/api/v1/me"),
        fetch("/api/v1/universities?includeSuggestions=1"),
      ]);
      const data = await meRes.json();
      const uniJson = await uniRes.json();
      if (Array.isArray(uniJson.data)) {
        setUniversities(uniJson.data);
      }
      if (data.data) {
        setProfile(data.data);
        setForm({
          name: data.data.name || "",
          email: data.data.email || "",
          phone: data.data.phone || "",
          address: data.data.address || "",
          universityName: data.data.university?.name || data.data.universityName || "",
          studentId: data.data.studentId || "",
          latitude: data.data.latitude != null ? String(data.data.latitude) : "",
          longitude: data.data.longitude != null ? String(data.data.longitude) : "",
          bio: data.data.bio || "",
        });
      }
    }
    load();
  }, []);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      const target = e.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        !cameraTriggerRef.current?.contains(target)
      ) {
        setMenuOpen(false);
      }
      if (uniWrapperRef.current && !uniWrapperRef.current.contains(target)) {
        setUniDropdownOpen(false);
        setHighlightedUniIdx(-1);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setMenuOpen(false);
    setAvatarError(null);

    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!ALLOWED_MIME_TYPES.includes(file.type) || !ALLOWED_EXTENSIONS.includes(ext)) {
      const msg = "Format file tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.";
      setAvatarError(msg);
      toast({ type: "error", title: "Format foto tidak valid", description: msg });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      const msg = "Ukuran file melebihi batas maksimal 2 MB.";
      setAvatarError(msg);
      toast({ type: "error", title: "Ukuran foto terlalu besar", description: msg });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextPreview = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(nextPreview);
  }

  async function handleSaveAvatar() {
    if (!selectedFile) return;
    setAvatarSaving(true);
    setAvatarError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("/api/v1/me/avatar", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        const msg = data.error?.message || "Gagal mengunggah foto profil.";
        setAvatarError(msg);
        toast({ type: "error", title: "Upload gagal", description: msg });
        return;
      }

      setProfile((prev: any) => ({ ...prev, avatarUrl: data.data.avatarUrl }));
      clearPreview();
      await update();
      toast({ type: "success", title: "Foto profil berhasil diperbarui" });
    } catch {
      const msg = "Terjadi kesalahan saat mengunggah foto profil.";
      setAvatarError(msg);
      toast({ type: "error", title: "Upload gagal", description: msg });
    } finally {
      setAvatarSaving(false);
    }
  }

  async function handleDeleteAvatar() {
    setAvatarDeleting(true);
    setAvatarError(null);

    try {
      const res = await fetch("/api/v1/me/avatar", { method: "DELETE" });
      const data = await res.json();

      if (!res.ok) {
        const msg = data.error?.message || "Gagal menghapus foto profil.";
        setAvatarError(msg);
        toast({ type: "error", title: "Hapus foto gagal", description: msg });
        return;
      }

      clearPreview();
      setProfile((prev: any) => ({ ...prev, avatarUrl: null }));
      setConfirmDeleteOpen(false);
      await update();
      toast({
        type: "success",
        title: "Foto profil dihapus",
        description: "Kembali menggunakan avatar default.",
      });
    } catch {
      const msg = "Terjadi kesalahan saat menghapus foto profil.";
      setAvatarError(msg);
      toast({ type: "error", title: "Hapus foto gagal", description: msg });
    } finally {
      setAvatarDeleting(false);
    }
  }

  function handleDetectLocation() {
    if (!navigator.geolocation) {
      toast({
        type: "error",
        title: "Browser tidak mendukung GPS",
        description: "Silakan masukkan latitude dan longitude secara manual.",
      });
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setLocating(false);
        toast({
          type: "success",
          title: "Koordinat GPS terdeteksi",
          description: "Klik Simpan Perubahan untuk menyimpan titik koordinat.",
        });
      },
      (err) => {
        setLocating(false);
        const msg =
          err.code === 1
            ? "Izin lokasi ditolak oleh browser. Aktifkan izin lokasi atau isi koordinat manual."
            : "Tidak dapat mengambil lokasi saat ini. Coba lagi atau isi secara manual.";
        toast({ type: "error", title: "Gagal mendeteksi lokasi", description: msg });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const latTrim = form.latitude.trim();
    const lngTrim = form.longitude.trim();
    if ((latTrim && !lngTrim) || (!latTrim && lngTrim)) {
      toast({
        type: "error",
        title: "Koordinat belum lengkap",
        description: "Isi keduanya (Latitude & Longitude) atau kosongkan keduanya.",
      });
      return;
    }

    let latitude: number | null = null;
    let longitude: number | null = null;
    if (latTrim && lngTrim) {
      latitude = Number(latTrim);
      longitude = Number(lngTrim);
      if (
        Number.isNaN(latitude) ||
        Number.isNaN(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
      ) {
        toast({
          type: "error",
          title: "Koordinat tidak valid",
          description: "Latitude harus -90..90 dan Longitude harus -180..180.",
        });
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          address: form.address,
          universityName: form.universityName,
          studentId: form.studentId || undefined,
          bio: form.bio,
          latitude,
          longitude,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ type: "success", title: "Profil berhasil diperbarui" });
        setProfile(data.data);
        setForm((prev) => ({
          ...prev,
          universityName: data.data.university?.name || data.data.universityName || "",
        }));
        fetch("/api/v1/universities?includeSuggestions=1")
          .then((r) => r.json())
          .then((j) => {
            if (Array.isArray(j.data)) setUniversities(j.data);
          })
          .catch(() => {});
        await update();
      } else {
        toast({
          type: "error",
          title: "Gagal memperbarui profil",
          description: data.error?.message,
        });
      }
    } catch {
      toast({ type: "error", title: "Terjadi kesalahan" });
    } finally {
      setLoading(false);
    }
  }

  if (!profile) return <div className="skeleton h-96 rounded-card" />;

  const activeAvatarSrc = previewUrl ?? profile.avatarUrl;
  const displayUniversityName = profile.university?.name || profile.universityName;
  const uniQuery = form.universityName.trim().toLowerCase();
  const uniSuggestions = universities.filter((u) =>
    uniQuery ? u.name.toLowerCase().includes(uniQuery) : true
  );
  const showUniDropdown = uniDropdownOpen && uniSuggestions.length > 0;

  return (
    <div className="w-full space-y-6">
      <h1 className="text-h2">Profil Saya</h1>

      {/* Account Info + Profile Photo */}
      <div className="card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {/* Circular avatar with camera trigger */}
            <div className="relative shrink-0">
              <UserAvatar
                src={activeAvatarSrc}
                name={profile.name}
                size="xl"
                className="ring-2 ring-brand-100"
              />
              <button
                ref={cameraTriggerRef}
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                disabled={avatarSaving || avatarDeleting}
                aria-label="Ubah foto profil"
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-brand-600 text-white hover:bg-brand-700 ring-2 ring-white shadow-sm flex items-center justify-center transition-colors disabled:opacity-50"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>

            <div className="min-w-0">
              <h2 className="text-h4 truncate">{profile.name}</h2>
              <div className="flex items-center gap-2 text-caption text-text-secondary mt-0.5">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{profile.email}</span>
              </div>
              {displayUniversityName && (
                <div className="flex items-center gap-2 text-caption text-text-secondary mt-0.5">
                  <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {displayUniversityName}
                    {profile.studentId ? ` · NIM ${profile.studentId}` : ""}
                  </span>
                </div>
              )}
              {profile.address && (
                <div className="flex items-start gap-2 text-caption text-text-secondary mt-0.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{profile.address}</span>
                </div>
              )}
              {profile.latitude != null && profile.longitude != null && (
                <div className="flex flex-wrap items-center gap-2 text-caption text-brand-700 mt-1">
                  <span className="inline-flex items-center gap-1">
                    <Compass className="h-3.5 w-3.5 shrink-0" />
                    {Number(profile.latitude).toFixed(4)}, {Number(profile.longitude).toFixed(4)}
                  </span>
                  <Link href="/nearby" className="text-xs font-medium underline hover:text-brand-800">
                    Lihat pengguna sekitar
                  </Link>
                </div>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {profile.status === "ACTIVE" ? (
                  <span className="badge-success">
                    <Shield className="h-3 w-3 mr-1" />
                    Terverifikasi
                  </span>
                ) : (
                  <span className="badge-warning">Menunggu Verifikasi</span>
                )}
              </div>
              <p className="text-[11px] text-text-tertiary mt-2">
                Format: JPG, JPEG, PNG, WEBP · Maks. 2 MB
              </p>
            </div>
          </div>

          {/* "Ubah Foto" button & dropdown choices */}
          <div className="relative self-start sm:self-center shrink-0" ref={menuRef}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setMenuOpen((prev) => !prev)}
              disabled={avatarSaving || avatarDeleting}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              <Camera className="h-4 w-4 text-brand-600" />
              Ubah Foto
            </Button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-48 bg-white rounded-card border border-border shadow-modal py-1 z-30 animate-fade-in"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-text-primary hover:bg-brand-50/60 transition-colors text-left"
                >
                  <Upload className="h-4 w-4 text-brand-600" />
                  Pilih Foto
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!profile.avatarUrl}
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmDeleteOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-status-danger hover:bg-status-danger-bg transition-colors text-left disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                >
                  <Trash2 className="h-4 w-4" />
                  Hapus Foto
                </button>
              </div>
            )}
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Pilih file foto profil"
        />

        {/* Preview bar before saving */}
        {selectedFile && previewUrl && (
          <div className="rounded-lg border border-brand-200 bg-brand-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-3 min-w-0">
              <UserAvatar src={previewUrl} name={profile.name} size="md" className="ring-1 ring-brand-200" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-brand-900">Preview foto profil baru</p>
                <p className="text-xs text-text-secondary truncate">
                  {selectedFile.name} · {formatFileSize(selectedFile.size)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={clearPreview}
                disabled={avatarSaving}
              >
                <X className="h-3.5 w-3.5" />
                Batal
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSaveAvatar}
                loading={avatarSaving}
              >
                <Check className="h-3.5 w-3.5" />
                Simpan Foto
              </Button>
            </div>
          </div>
        )}

        {avatarError && (
          <p className="text-caption text-status-danger bg-status-danger-bg border border-status-danger-border rounded-lg px-3 py-2" role="alert">
            {avatarError}
          </p>
        )}
      </div>

      {/* Student Verification (KTM) */}
      <VerificationSection accountStatus={profile.status} />

      {/* Edit Form */}
      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <h2 className="text-h4 mb-2">Edit Profil</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Nama Lengkap"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="nama@email.com"
            required
          />
          <Input
            label="Nomor Telepon"
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="08xxxxxxxxxx"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="relative" ref={uniWrapperRef}>
            <Input
              label="Perguruan Tinggi"
              name="universityName"
              value={form.universityName}
              onFocus={() => setUniDropdownOpen(true)}
              onChange={(e) => {
                setForm({ ...form, universityName: e.target.value });
                setUniDropdownOpen(true);
                setHighlightedUniIdx(-1);
              }}
              onKeyDown={(e) => {
                if (!showUniDropdown) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setHighlightedUniIdx((prev) =>
                    prev < uniSuggestions.length - 1 ? prev + 1 : 0
                  );
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setHighlightedUniIdx((prev) =>
                    prev > 0 ? prev - 1 : uniSuggestions.length - 1
                  );
                } else if (e.key === "Enter" && highlightedUniIdx >= 0) {
                  e.preventDefault();
                  const chosen = uniSuggestions[highlightedUniIdx];
                  if (chosen) {
                    setForm({ ...form, universityName: chosen.name });
                    setUniDropdownOpen(false);
                    setHighlightedUniIdx(-1);
                  }
                } else if (e.key === "Escape") {
                  setUniDropdownOpen(false);
                  setHighlightedUniIdx(-1);
                }
              }}
              placeholder="Masukkan nama perguruan tinggi Anda"
              autoComplete="off"
              role="combobox"
              aria-expanded={showUniDropdown}
              aria-autocomplete="list"
            />
            {showUniDropdown && (
              <ul
                role="listbox"
                aria-label="Rekomendasi perguruan tinggi"
                className="absolute left-0 right-0 mt-1 max-h-52 overflow-y-auto bg-white rounded-lg border border-border shadow-modal py-1 z-30"
              >
                {uniSuggestions.map((u, idx) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={highlightedUniIdx === idx}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setForm({ ...form, universityName: u.name });
                        setUniDropdownOpen(false);
                        setHighlightedUniIdx(-1);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-sm flex items-center gap-2 transition-colors ${
                        highlightedUniIdx === idx
                          ? "bg-brand-50 text-brand-700 font-medium"
                          : "text-text-primary hover:bg-surface-secondary"
                      }`}
                    >
                      <GraduationCap className="h-4 w-4 text-brand-600 shrink-0" />
                      <span className="truncate">{u.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Input
            label="NIM"
            value={form.studentId}
            onChange={(e) => setForm({ ...form, studentId: e.target.value })}
            placeholder="Contoh: 2021010001"
          />
        </div>
        <Textarea
          label="Alamat"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          maxLength={300}
          rows={2}
          showCount
          placeholder="Contoh: Jl. Margonda Raya No. 10, Depok / Kos Melati"
        />

        {/* Coordinate Picker */}
        <div className="rounded-lg border border-border bg-surface-secondary/70 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-label text-text-primary flex items-center gap-1.5">
                <Compass className="h-4 w-4 text-brand-600" />
                Titik Koordinat Lokasi
              </p>
              <p className="text-caption text-text-secondary">
                Digunakan untuk menemukan dan dijangkau pengguna terdekat di sekitar Anda.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleDetectLocation}
                loading={locating}
              >
                <LocateFixed className="h-3.5 w-3.5 text-brand-600" />
                Gunakan Lokasi GPS
              </Button>
              {(form.latitude || form.longitude) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setForm({ ...form, latitude: "", longitude: "" })}
                >
                  Hapus
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Latitude"
              type="number"
              step="any"
              value={form.latitude}
              onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              placeholder="-6.362700"
            />
            <Input
              label="Longitude"
              type="number"
              step="any"
              value={form.longitude}
              onChange={(e) => setForm({ ...form, longitude: e.target.value })}
              placeholder="106.827000"
            />
          </div>
        </div>

        <Textarea
          label="Bio"
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          maxLength={500}
          showCount
          placeholder="Ceritakan sedikit tentang diri Anda..."
        />
        <Button type="submit" loading={loading}>Simpan Perubahan</Button>
      </form>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteAvatar}
        title="Hapus Foto Profil"
        description="Foto profil Anda akan dihapus dan kembali menggunakan avatar default. Lanjutkan?"
        confirmText="Hapus Foto"
        variant="danger"
        loading={avatarDeleting}
      />
    </div>
  );
}
