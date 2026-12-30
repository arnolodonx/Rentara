import Link from "next/link";
import { Package } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface-secondary mt-auto">
      <div className="container-page py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <Link href="/" className="flex items-center gap-2 font-bold text-lg text-brand-700 mb-3">
              <Package className="h-5 w-5" aria-hidden="true" />
              <span>Rentara</span>
            </Link>
            <p className="text-caption text-text-secondary max-w-xs">
              Platform marketplace penyewaan perlengkapan antar mahasiswa. Temukan dan sewakan barang dengan mudah.
            </p>
          </div>
          <div>
            <h4 className="text-label text-text-primary mb-3">Navigasi</h4>
            <ul className="space-y-2">
              <li><Link href="/marketplace" className="text-caption text-text-secondary hover:text-brand-600 transition-colors">Marketplace</Link></li>
              <li><Link href="/nearby" className="text-caption text-text-secondary hover:text-brand-600 transition-colors">Sekitar Saya</Link></li>
              <li><Link href="/dashboard" className="text-caption text-text-secondary hover:text-brand-600 transition-colors">Dashboard</Link></li>
              <li><Link href="/my-products" className="text-caption text-text-secondary hover:text-brand-600 transition-colors">Sewakan Barang</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-label text-text-primary mb-3">Informasi</h4>
            <ul className="space-y-2">
              <li><span className="text-caption text-text-secondary">Versi MVP — Simulasi</span></li>
              <li><span className="text-caption text-text-tertiary">Platform simulasi untuk keperluan akademik. Tidak ada transaksi uang sungguhan.</span></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border mt-8 pt-6 text-center">
          <p className="text-caption text-text-tertiary">
            © {new Date().getFullYear()} Rentara. Dibuat untuk proyek Pemrograman Web.
          </p>
        </div>
      </div>
    </footer>
  );
}
