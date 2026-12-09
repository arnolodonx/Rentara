import Link from "next/link";
import { PackageOpen, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-secondary px-4">
      <div className="text-center max-w-md space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto">
          <PackageOpen className="h-8 w-8" />
        </div>
        <h1 className="text-3xl font-bold text-text-primary">404 — Halaman Tidak Ditemukan</h1>
        <p className="text-body text-text-secondary">
          Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link href="/" className="btn-primary">
            <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
          </Link>
          <Link href="/marketplace" className="btn-secondary">
            Jelajahi Marketplace
          </Link>
        </div>
      </div>
    </div>
  );
}
