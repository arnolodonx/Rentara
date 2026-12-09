"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { User, Shield, Mail, Phone } from "lucide-react";

export default function ProfilePage() {
  const { data: session, update } = useSession();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState({ name: "", phone: "", bio: "" });

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/v1/me");
      const data = await res.json();
      if (data.data) {
        setProfile(data.data);
        setForm({ name: data.data.name || "", phone: data.data.phone || "", bio: data.data.bio || "" });
      }
    }
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/v1/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ type: "success", title: "Profil berhasil diperbarui" });
        setProfile(data.data);
        await update();
      } else {
        toast({ type: "error", title: "Gagal memperbarui profil", description: data.error?.message });
      }
    } catch {
      toast({ type: "error", title: "Terjadi kesalahan" });
    } finally {
      setLoading(false);
    }
  }

  if (!profile) return <div className="skeleton h-96 rounded-card" />;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-h2">Profil Saya</h1>

      {/* Account Info */}
      <div className="card p-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-full bg-brand-100 flex items-center justify-center">
            <User className="h-8 w-8 text-brand-600" />
          </div>
          <div>
            <h2 className="text-h4">{profile.name}</h2>
            <div className="flex items-center gap-2 text-caption text-text-secondary">
              <Mail className="h-3 w-3" /> {profile.email}
            </div>
            <div className="mt-1">
              {profile.status === "ACTIVE" ? (
                <span className="badge-success"><Shield className="h-3 w-3 mr-1" />Terverifikasi</span>
              ) : (
                <span className="badge-warning">Menunggu Verifikasi</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Form */}
      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <h2 className="text-h4 mb-2">Edit Profil</h2>
        <Input
          label="Nama Lengkap"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <Input
          label="Nomor Telepon"
          type="tel"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          placeholder="08xxxxxxxxxx"
        />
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
    </div>
  );
}
