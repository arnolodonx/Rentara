"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Users, UserCheck, UserRoundSearch, Package, CalendarCheck, AlertTriangle, FileCheck, Clock, CreditCard,
} from "lucide-react";
import { SkeletonCard } from "@/components/ui/skeleton";
import { formatRelative, formatRupiah } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";

type Stats = {
  totalUsers: number; totalProducts: number; totalBookings: number; totalDisputes: number;
  activeUsers: number; unverifiedUsers: number; activeProducts: number; pendingVerifications: number; openDisputes: number;
};

type RecentBooking = {
  id: string; status: string; grandTotal: number; createdAt: string;
  product: { title: string };
  renter: { name: string };
};

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentBookings, setRecentBookings] = useState<RecentBooking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/dashboard");
      return;
    }
    if (status === "unauthenticated") router.push("/login");
  }, [session, status, router]);

  useEffect(() => {
    if (session?.user?.role !== "ADMIN") return;
    fetch("/api/v1/admin/stats")
      .then((r) => r.json())
      .then((j) => {
        setStats(j.data?.stats);
        setRecentBookings(j.data?.recentBookings || []);
      })
      .finally(() => setLoading(false));
  }, [session]);

  if (loading) return <div className="space-y-4">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>;

  const userStatCards = [
    {
      label: "Total Pengguna",
      value: stats?.totalUsers ?? 0,
      description: "Seluruh mahasiswa terdaftar di Rentara",
      icon: Users,
      href: "/admin/users?role=USER",
      iconBox: "bg-brand-50 text-brand-600",
      hoverBorder: "hover:border-brand-300",
    },
    {
      label: "Pengguna Aktif",
      value: stats?.activeUsers ?? 0,
      description: "Akun mahasiswa aktif & dapat menyewa",
      icon: UserCheck,
      href: "/admin/users?role=USER&status=ACTIVE",
      iconBox: "bg-green-50 text-green-600",
      hoverBorder: "hover:border-green-300",
    },
    {
      label: "Belum Terverifikasi",
      value: stats?.unverifiedUsers ?? 0,
      description: "Belum menyelesaikan verifikasi identitas",
      icon: UserRoundSearch,
      href: "/admin/verifications?status=PENDING",
      iconBox: "bg-orange-50 text-orange-600",
      hoverBorder: "hover:border-orange-300",
    },
  ];

  const platformStatCards = [
    { label: "Total Produk", value: stats?.totalProducts, icon: Package, sub: `${stats?.activeProducts ?? 0} aktif`, href: "/admin/users", color: "text-brand-600" },
    { label: "Total Booking", value: stats?.totalBookings, icon: CalendarCheck, sub: "Sepanjang waktu", href: "/admin/users", color: "text-brand-600" },
    { label: "Sengketa Terbuka", value: stats?.openDisputes, icon: AlertTriangle, sub: `${stats?.totalDisputes ?? 0} total`, href: "/admin/disputes", color: "text-red-600" },
    { label: "Verifikasi Pending", value: stats?.pendingVerifications, icon: FileCheck, sub: "Dokumen menunggu review", href: "/admin/verifications?status=PENDING", color: "text-amber-600" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Admin Dashboard</h1>
        <p className="text-text-secondary mt-1">Overview pengguna dan aktivitas platform Rentara.</p>
      </div>

      {/* User Statistics Cards */}
      <section aria-labelledby="admin-user-stats">
        <h2 id="admin-user-stats" className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">
          Statistik Pengguna Mahasiswa
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {userStatCards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className={`card p-5 transition-all hover:shadow-card-hover ${card.hoverBorder}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text-secondary">{card.label}</p>
                  <p className="text-3xl font-bold text-text-primary mt-1">{card.value}</p>
                  <p className="text-xs text-text-tertiary mt-1.5">{card.description}</p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconBox}`}>
                  <card.icon className="h-5 w-5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Platform Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {platformStatCards.map((card) => (
          <Link key={card.label} href={card.href} className="card p-4 hover:shadow-card-hover transition-shadow">
            <div className={`${card.color} mb-2`}>
              <card.icon className="h-5 w-5" />
            </div>
            <p className="text-2xl font-bold text-text-primary">{card.value ?? "—"}</p>
            <p className="text-sm font-medium text-text-secondary">{card.label}</p>
            <p className="text-xs text-text-tertiary mt-0.5">{card.sub}</p>
          </Link>
        ))}
      </div>

      {/* Recent Bookings */}
      <div className="card">
        <div className="p-4 border-b border-border-primary">
          <h2 className="font-semibold text-text-primary">Booking Terbaru</h2>
        </div>
        <div className="divide-y divide-border-primary">
          {recentBookings.length === 0 ? (
            <div className="p-6 text-center text-text-secondary text-sm">Belum ada booking.</div>
          ) : (
            recentBookings.map((b) => (
              <div key={b.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium text-text-primary truncate">{b.product.title}</p>
                  <p className="text-sm text-text-secondary">oleh {b.renter.name} · {formatRelative(b.createdAt)}</p>
                </div>
                <div className="shrink-0 flex items-center gap-3">
                  <span className="text-sm font-semibold">{formatRupiah(b.grandTotal)}</span>
                  <StatusBadge type="booking" status={b.status} />
                  <Link href={`/bookings/${b.id}`} className="text-xs text-brand-600 hover:underline">Detail</Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Kelola Pengguna", href: "/admin/users", icon: Users },
          { label: "Verifikasi", href: "/admin/verifications", icon: FileCheck },
          { label: "Moderasi Produk", href: "/admin/products", icon: Package },
          { label: "Sengketa", href: "/admin/disputes", icon: AlertTriangle },
          { label: "Pembayaran", href: "/admin/payments", icon: CreditCard },
          { label: "Audit Log", href: "/admin/audit-logs", icon: Clock },
        ].map((link) => (
          <Link key={link.href} href={link.href} className="card p-4 flex flex-col items-center gap-2 text-center hover:shadow-md transition-shadow">
            <link.icon className="h-5 w-5 text-brand-600" />
            <span className="text-sm font-medium text-text-primary">{link.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
