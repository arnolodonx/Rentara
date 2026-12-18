"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

type University = {
  id: string;
  name: string;
  domain: string;
};

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [universities, setUniversities] = useState<University[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    universityId: "",
    studentId: "",
  });

  useEffect(() => {
    fetch("/api/v1/universities")
      .then((res) => res.json())
      .then((json) => {
        if (Array.isArray(json.data)) {
          setUniversities(json.data);
        }
      })
      .catch(() => {
        // Fallback silently if universities fail to load
      });
  }, []);

  function updateField(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  }

  function validate() {
    const e: Record<string, string> = {};
    if (!form.name || form.name.length < 2) e.name = "Nama minimal 2 karakter";
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Format email tidak valid";
    if (!form.password || form.password.length < 8) e.password = "Password minimal 8 karakter";
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password))
      e.password = "Password harus mengandung huruf besar, huruf kecil, dan angka";
    if (form.studentId && form.studentId.trim().length > 50)
      e.studentId = "NIM maksimal 50 karakter";
    return e;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length > 0) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.error?.details) {
          const fieldErrors: Record<string, string> = {};
          for (const d of data.error.details) fieldErrors[d.field] = d.message;
          setErrors(fieldErrors);
        } else {
          toast({ type: "error", title: "Gagal mendaftar", description: data.error?.message || "Silakan coba lagi." });
        }
        return;
      }

      toast({ type: "success", title: "Pendaftaran berhasil!", description: "Silakan masuk dengan akun baru Anda." });
      router.push("/login");
    } catch {
      toast({ type: "error", title: "Terjadi kesalahan", description: "Silakan coba lagi." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="mb-6">
        <h1 className="text-h2 text-text-primary">Daftar Akun Baru</h1>
        <p className="text-body text-text-secondary mt-1">
          Buat akun Rentara untuk mulai menyewa atau menyewakan barang.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nama Lengkap"
          name="name"
          placeholder="Nama lengkap Anda"
          value={form.name}
          onChange={(e) => updateField("name", e.target.value)}
          error={errors.name}
          autoComplete="name"
          required
        />
        <Input
          label="Email"
          type="email"
          name="email"
          placeholder="nama@email.com"
          value={form.email}
          onChange={(e) => updateField("email", e.target.value)}
          error={errors.email}
          autoComplete="email"
          required
        />
        <Input
          label="Password"
          type="password"
          name="password"
          placeholder="Minimal 8 karakter"
          value={form.password}
          onChange={(e) => updateField("password", e.target.value)}
          error={errors.password}
          helperText="Harus mengandung huruf besar, huruf kecil, dan angka"
          autoComplete="new-password"
          required
        />
        <Input
          label="Nomor Telepon (Opsional)"
          type="tel"
          name="phone"
          placeholder="08xxxxxxxxxx"
          value={form.phone}
          onChange={(e) => updateField("phone", e.target.value)}
          error={errors.phone}
        />
        <Select
          label="Asal Perguruan Tinggi (Opsional)"
          name="universityId"
          value={form.universityId}
          onChange={(e) => updateField("universityId", e.target.value)}
          error={errors.universityId}
          options={[
            { value: "", label: "Pilih perguruan tinggi..." },
            ...universities.map((u) => ({ value: u.id, label: u.name })),
          ]}
        />
        <Input
          label="Nomor Induk Mahasiswa / NIM (Opsional)"
          name="studentId"
          placeholder="Contoh: 2021010001"
          value={form.studentId}
          onChange={(e) => updateField("studentId", e.target.value)}
          error={errors.studentId}
        />
        <Button type="submit" loading={loading} className="w-full">
          Daftar
        </Button>
      </form>

      <p className="text-center text-caption text-text-secondary mt-6">
        Sudah punya akun?{" "}
        <Link href="/login" className="text-brand-600 font-medium hover:underline">
          Masuk
        </Link>
      </p>
    </div>
  );
}
