"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { resolveLoginErrorMessage } from "@/lib/auth-errors";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState("");
  const [form, setForm] = useState({ email: "", password: "" });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setAuthError("");
    if (!form.email) return setErrors({ email: "Email wajib diisi" });
    if (!form.password) return setErrors({ password: "Password wajib diisi" });

    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email: form.email.trim(),
        password: form.password,
        redirect: false,
      });

      if (res?.error) {
        const msg = resolveLoginErrorMessage(res.code ?? res.error);
        setAuthError(msg);
        toast({ type: "error", title: "Gagal masuk", description: msg });
      } else {
        toast({ type: "success", title: "Berhasil masuk!" });
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      toast({ type: "error", title: "Terjadi kesalahan", description: "Silakan coba lagi." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="mb-6">
        <h1 className="text-h2 text-text-primary">Masuk ke Rentara</h1>
        <p className="text-body text-text-secondary mt-1">
          Masukkan email dan password Anda untuk melanjutkan.
        </p>
      </div>

      {authError && (
        <div className="mb-4 rounded-lg border border-status-danger/30 bg-status-danger-bg px-4 py-3 text-sm text-status-danger" role="alert">
          {authError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          name="email"
          placeholder="nama@email.com"
          value={form.email}
          onChange={(e) => {
            setForm({ ...form, email: e.target.value });
            if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
            if (authError) setAuthError("");
          }}
          error={errors.email}
          autoComplete="email"
          required
        />
        <div className="w-full">
          <label htmlFor="password" className="label">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Masukkan password"
              value={form.password}
              onChange={(e) => {
                setForm({ ...form, password: e.target.value });
                if (errors.password) setErrors((prev) => ({ ...prev, password: "" }));
                if (authError) setAuthError("");
              }}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              className={`input-field pr-10 ${errors.password ? "input-error" : ""}`}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-text-secondary"
              aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p id="password-error" className="error-text" role="alert">{errors.password}</p>
          )}
        </div>
        <Button type="submit" loading={loading} className="w-full">
          Masuk
        </Button>
      </form>

      <p className="text-center text-caption text-text-secondary mt-6">
        Belum punya akun?{" "}
        <Link href="/register" className="text-brand-600 font-medium hover:underline">
          Daftar sekarang
        </Link>
      </p>
    </div>
  );
}
