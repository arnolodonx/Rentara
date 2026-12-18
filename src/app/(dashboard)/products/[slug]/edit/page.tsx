"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2, X, Plus, PauseCircle, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/ui/modal";
import { SkeletonCard } from "@/components/ui/skeleton";
import { AvailabilityBlockManager } from "@/components/products/availability-manager";

type Category = { id: string; name: string; slug: string };
type Product = {
  id: string; title: string; slug: string; description: string;
  condition: string; pricePerDay: number; depositAmount: number; location: string;
  categoryId: string; status: string;
  images: { id: string; url: string }[];
  category: { id: string; name: string };
};

const CONDITIONS = [
  { value: "NEW", label: "Baru" },
  { value: "LIKE_NEW", label: "Seperti Baru" },
  { value: "GOOD", label: "Baik" },
  { value: "FAIR", label: "Cukup" },
];

export default function EditProductPage({ params }: { params: { slug: string } }) {
  const router = useRouter();
  const { toast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [archiveModal, setArchiveModal] = useState(false);

  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [condition, setCondition] = useState("GOOD");
  const [pricePerDay, setPricePerDay] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [location, setLocation] = useState("");

  const [newImages, setNewImages] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  const [deletingImageId, setDeletingImageId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        fetch(`/api/v1/products/${params.slug}`),
        fetch("/api/v1/categories"),
      ]);
      const prodJson = await prodRes.json();
      const catJson = await catRes.json();
      const p = prodJson.data;
      if (p) {
        setProduct(p);
        setTitle(p.title);
        setCategoryId(p.categoryId);
        setDescription(p.description);
        setCondition(p.condition);
        setPricePerDay(String(p.pricePerDay));
        setDepositAmount(String(p.depositAmount || 0));
        setLocation(p.location);
      }
      setCategories(Array.isArray(catJson.data) ? catJson.data : (catJson.data?.categories || []));
      setLoading(false);
    }
    load();
  }, [params.slug]);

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

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!validate() || !product) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(), categoryId, description: description.trim(),
          condition, pricePerDay: parseInt(pricePerDay, 10),
          depositAmount: parseInt(depositAmount || "0", 10), location: location.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || "Gagal menyimpan.");

      // Upload new images
      for (const img of newImages) {
        const form = new FormData();
        form.append("file", img);
        await fetch(`/api/v1/products/${product.id}/images`, { method: "POST", body: form });
      }

      toast({ type: "success", title: "Produk berhasil diperbarui!" });
      router.push("/my-products");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Gagal menyimpan.";
      toast({ type: "error", title: message });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteImage(imageId: string) {
    setDeletingImageId(imageId);
    try {
      await fetch(`/api/v1/products/${product!.id}/images`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageId }),
      });
      setProduct((prev) => prev ? { ...prev, images: prev.images.filter((i) => i.id !== imageId) } : prev);
      toast({ type: "success", title: "Foto dihapus." });
    } catch {
      toast({ type: "error", title: "Gagal menghapus foto." });
    } finally {
      setDeletingImageId(null);
    }
  }

  async function handleArchive() {
    if (!product) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ARCHIVED" }),
      });
      if (!res.ok) throw new Error("Gagal mengarsipkan produk.");
      toast({ type: "success", title: "Produk diarsipkan." });
      router.push("/my-products");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Gagal mengarsipkan.";
      toast({ type: "error", title: message });
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePause() {
    if (!product) return;
    const nextStatus = product.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Gagal mengubah status produk.");
      setProduct((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      toast({
        type: "success",
        title: nextStatus === "PAUSED" ? "Listing dijeda sementara." : "Listing diaktifkan kembali.",
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Gagal mengubah status produk.";
      toast({ type: "error", title: message });
    } finally {
      setSaving(false);
    }
  }

  function handleNewImages(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    const existing = product?.images.length || 0;
    if (existing + newImages.length + files.length > 5) {
      toast({ type: "error", title: "Maksimal 5 foto produk." });
      return;
    }
    setNewImages((prev) => [...prev, ...files]);
    files.forEach((f) => {
      const r = new FileReader();
      r.onload = (ev) => setNewPreviews((prev) => [...prev, ev.target?.result as string]);
      r.readAsDataURL(f);
    });
  }

  if (loading) return <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}</div>;
  if (!product) return <div className="text-center py-16">Produk tidak ditemukan.</div>;

  return (
    <div className="w-full">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-text-secondary hover:text-text-primary">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold text-text-primary">Edit Produk</h1>
        <div className="ml-auto flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleTogglePause}
            disabled={saving}
          >
            {product.status === "ACTIVE" ? (
              <>
                <PauseCircle className="h-4 w-4 mr-1" /> Jeda Listing
              </>
            ) : (
              <>
                <PlayCircle className="h-4 w-4 mr-1" /> Aktifkan
              </>
            )}
          </Button>
          <Button variant="danger" size="sm" onClick={() => setArchiveModal(true)}>
            <Trash2 className="h-4 w-4 mr-1" /> Arsipkan
          </Button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Images */}
        <div className="card p-4 space-y-3">
          <label className="label">Foto Produk</label>
          <div className="flex flex-wrap gap-3">
            {product.images.map((img) => (
              <div key={img.id} className="relative w-24 h-24 rounded-lg overflow-hidden border border-border-primary">
                <img src={img.url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => handleDeleteImage(img.id)}
                  disabled={deletingImageId === img.id}
                  className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            {newPreviews.map((src, i) => (
              <div key={`new-${i}`} className="relative w-24 h-24 rounded-lg overflow-hidden border border-brand-200">
                <img src={src} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => { setNewImages((p) => p.filter((_, j) => j !== i)); setNewPreviews((p) => p.filter((_, j) => j !== i)); }}
                  className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            {product.images.length + newImages.length < 5 && (
              <label className="w-24 h-24 rounded-lg border-2 border-dashed border-border-primary flex flex-col items-center justify-center cursor-pointer hover:border-brand-400">
                <Plus className="h-5 w-5 text-text-tertiary" />
                <span className="text-xs text-text-tertiary mt-1">Tambah</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleNewImages} />
              </label>
            )}
          </div>
        </div>

        <div className="card p-4 space-y-4">
          <h2 className="font-semibold text-text-primary">Informasi Dasar</h2>
          <Input label="Judul Produk" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} required />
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
          <Textarea label="Deskripsi" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} error={errors.description} required />
        </div>

        <div className="card p-4 space-y-4">
          <h2 className="font-semibold text-text-primary">Harga & Deposit</h2>
          <Input label="Harga per Hari (Rp)" type="number" value={pricePerDay} onChange={(e) => setPricePerDay(e.target.value)} error={errors.pricePerDay} required />
          <Input label="Deposit (Rp)" type="number" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} />
        </div>

        <div className="card p-4 space-y-4">
          <h2 className="font-semibold text-text-primary">Lokasi</h2>
          <Input label="Lokasi" value={location} onChange={(e) => setLocation(e.target.value)} error={errors.location} required />
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="ghost" onClick={() => router.back()}>Batal</Button>
          <Button type="submit" loading={saving} className="flex-1">Simpan Perubahan</Button>
        </div>
      </form>

      <div className="mt-6">
        <AvailabilityBlockManager productId={product.id} />
      </div>

      <ConfirmDialog
        open={archiveModal}
        onClose={() => setArchiveModal(false)}
        onConfirm={handleArchive}
        title="Arsipkan Produk?"
        description="Produk yang diarsipkan tidak akan tampil di marketplace. Anda bisa mengaktifkan kembali kapan saja."
        confirmText="Arsipkan"
        variant="danger"
        loading={saving}
      />
    </div>
  );
}
