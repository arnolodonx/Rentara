"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { Package, ShoppingBag, CalendarCheck, Star, Wallet } from "lucide-react";
import Link from "next/link";
import { SkeletonCard } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/v1/me");
        const data = await res.json();
        if (data.data) setStats(data.data);
      } catch {}
      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48" />
        <div data-tour="dashboard-summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-24 rounded-card" />
          ))}
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Produk Listing",
      value: stats?.stats?.productCount ?? 0,
      icon: Package,
      color: "text-brand-600 bg-brand-50",
      href: "/my-products",
    },
    {
      label: "Total Sewaan",
      value: stats?.stats?.rentalCount ?? 0,
      icon: ShoppingBag,
      color: "text-green-600 bg-green-50",
      href: "/my-rentals",
    },
    {
      label: "Ulasan Ditulis",
      value: stats?.stats?.reviewCount ?? 0,
      icon: Star,
      color: "text-amber-600 bg-amber-50",
      href: "#",
    },
    {
      label: "Status Akun",
      value: stats?.status === "ACTIVE" ? "Aktif" : "Menunggu Verifikasi",
      icon: CalendarCheck,
      color: stats?.status === "ACTIVE" ? "text-green-600 bg-green-50" : "text-amber-600 bg-amber-50",
      href: "/profile",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h2">Selamat datang, {session?.user?.name?.split(" ")[0]}!</h1>
        <p className="text-body text-text-secondary">
          Kelola produk, pesanan, dan aktivitas sewa Anda dari sini.
        </p>
      </div>

      <div data-tour="dashboard-summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Link key={s.label} href={s.href} className="card p-4 hover:shadow-card-hover transition-shadow">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.color}`}>
                <s.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-caption text-text-secondary">{s.label}</p>
                <p className="text-h4">{s.value}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="card p-6">
        <h2 className="text-h4 mb-4">Aksi Cepat</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/products/new" data-tour="quick-add-product" className="btn-primary">
            <Package className="h-4 w-4" /> Tambah Produk
          </Link>
          <Link href="/marketplace" className="btn-secondary">
            <ShoppingBag className="h-4 w-4" /> Jelajahi Marketplace
          </Link>
          <Link href="/owner-bookings" data-tour="quick-orders" className="btn-secondary">
            <CalendarCheck className="h-4 w-4" /> Lihat Pesanan Masuk
          </Link>
          <Link href="/earnings" className="btn-secondary">
            <Wallet className="h-4 w-4" /> Lihat Pendapatan
          </Link>
        </div>
      </div>
    </div>
  );
}
