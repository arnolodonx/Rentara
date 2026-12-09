"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Upload, X, Plus, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";

type Category = { id: string; name: string; slug: string };

const CONDITIONS = [
  { value: "NEW", label: "Baru" },
  { value: "LIKE_NEW", label: "Seperti Baru" },
  { value: "GOOD", label: "Baik" },
  { value: "FAIR", label: "Cukup" },
];

export default function NewProductPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { toast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [condition, setCondition] = useState("GOOD");
  const [pricePerDay, setPricePerDay] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [location, setLocation] = useState("");

  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    fetch("/api/v1/categories")
      .then((r) => r.json())
      .then((j) => setCategories(Array.isArray(j.data) ? j.data : (j.data?.categories || [])));
  }, [status, router]);

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (images.length + files.length > 5) {
      toast({ type: "error", title: "Maksimal 5 foto produk." });
      return;
    }
    const newFiles = files.slice(0, 5 - images.length);
    setImages((prev) => [...prev, ...newFiles]);
    newFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => setImagePreviews((prev) => [...prev, ev.target?.result as string]);
      reader.readAsDataURL(file);
    });
  }

  function removeImage(idx: number) {
    setImages((prev) => prev.filter((_, i) => i !== idx));
    setImagePreviews((prev) => prev.filter((_, i) => i !== idx));
  }

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (title.trim().length < 5) errs.title = "Judul minimal 5 karakter.";
    if (!categoryId) errs.categoryId = "Pilih kategori.";
    if (description.trim().length < 20) errs.description = "Deskripsi minimal 20 karakter.";
    if (!pricePerDay || isNaN(Number(pricePerDay)) || Number(pricePerDay) < 1000)
      errs.pricePerDay = "Harga minimal Rp 1.000.";
    if (!location.trim()) errs.location = "Lokasi wajib diisi.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);

    try {
      const res = await fetch("/api/v1/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          categoryId,
          description: description.trim(),
          condition,
          pricePerDay: parseInt(pricePerDay, 10),
          depositAmount: depositAmount ? parseInt(depositAmount, 10) : 0,
          location: location.trim(),
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || "Gagal membuat produk.");

      const productId = json.data?.id;

      // Upload images if any
      if (images.length > 0 && productId) {
        setUploadingImages(true);
        for (const img of images) {
          const form = new FormData();
          form.append("file", img);
          await fetch(`/api/v1/products/${productId}/images`, { method: "POST", body: form });
        }
        setUploadingImages(false);
      }

      toast({ type: "success", title: "Produk berhasil dibuat!" });
      router.push("/my-products");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Gagal membuat produk.";
      toast({ type: "error", title: message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-text-secondary hover:text-text-primary">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Tambah Produk Baru</h1>
          <p className="text-text-secondary mt-0.5">Isi detail perlengkapan yang ingin Anda sewakan.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Images */}
        <div className="card p-4 space-y-3">
          <label className="label">Foto Produk (Maks. 5)</label>
          <div className="flex flex-wrap gap-3">
            {imagePreviews.map((src, i) => (
              <div key={i} className="relative w-24 h-24 rounded-lg overflow-hidden border border-border-primary">
                <img src={src} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            {images.length < 5 && (
              <label className="w-24 h-24 rounded-lg border-2 border-dashed border-border-primary flex flex-col items-center justify-center cursor-pointer hover:border-brand-400 transition-colors">
                <Plus className="h-5 w-5 text-text-tertiary" />
                <span className="text-xs text-text-tertiary mt-1">Tambah</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageSelect} />
              </label>
            )}
          </div>
          <p className="text-xs text-text-tertiary">Format: JPEG, PNG, WebP. Maks 5MB per foto.</p>
        </div>

        {/* Basic Info */}
        <div className="card p-4 space-y-4">
          <h2 className="font-semibold text-text-primary">Informasi Dasar</h2>
          <Input
            label="Judul Produk"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Kamera DSLR Canon EOS 600D"
            error={errors.title}
            required
          />
          <Select
            label="Kategori"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            error={errors.categoryId}
            placeholder="Pilih kategori..."
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            required
          />
          <Select
            label="Kondisi"
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            options={CONDITIONS}
          />
          <Textarea
            label="Deskripsi"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan detail produk, termasuk aksesori yang disertakan, cara pemakaian, dll."
            rows={4}
            error={errors.description}
            required
          />
        </div>

        {/* Pricing */}
        <div className="card p-4 space-y-4">
          <h2 className="font-semibold text-text-primary">Harga & Deposit</h2>
          <Input
            label="Harga Sewa per Hari (Rp)"
            type="number"
            value={pricePerDay}
            onChange={(e) => setPricePerDay(e.target.value)}
            placeholder="50000"
            error={errors.pricePerDay}
            required
          />
          <Input
            label="Deposit (Rp) — opsional"
            type="number"
            value={depositAmount}
            onChange={(e) => setDepositAmount(e.target.value)}
            placeholder="0"
          />
        </div>

        {/* Location */}
        <div className="card p-4 space-y-4">
          <h2 className="font-semibold text-text-primary">Lokasi</h2>
          <Input
            label="Lokasi Produk"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Contoh: Kampus Utama, Gedung Teknik"
            error={errors.location}
            required
          />
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="ghost" onClick={() => router.back()}>Batal</Button>
          <Button type="submit" loading={loading || uploadingImages} className="flex-1">
            <Upload className="h-4 w-4 mr-2" /> Publikasikan Produk
          </Button>
        </div>
      </form>
    </div>
  );
}
