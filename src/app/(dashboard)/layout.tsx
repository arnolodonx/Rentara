"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  LayoutDashboard, Package, CalendarCheck, ShoppingBag, Wallet,
  Bell, User, Shield, Users, FileCheck, AlertTriangle,
  ClipboardList, Menu, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Navbar } from "@/components/layout/navbar";
import { useState } from "react";

const userLinks = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/my-products", label: "Produk Saya", icon: Package },
  { href: "/owner-bookings", label: "Pesanan Masuk", icon: CalendarCheck },
  { href: "/earnings", label: "Pendapatan", icon: Wallet },
  { href: "/my-rentals", label: "Kelola Sewa ", icon: ShoppingBag },
  { href: "/notifications", label: "Notifikasi", icon: Bell },
  { href: "/profile", label: "Profil", icon: User },
];

const adminLinks = [
  { href: "/admin", label: "Overview", icon: Shield },
  { href: "/admin/users", label: "Pengguna", icon: Users },
  { href: "/admin/verifications", label: "Verifikasi", icon: FileCheck },
  { href: "/admin/disputes", label: "Sengketa", icon: AlertTriangle },
  { href: "/admin/audit-logs", label: "Audit Log", icon: ClipboardList },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAdmin = session?.user?.role === "ADMIN";

  function NavLink({ href, label, icon: Icon }: { href: string; label: string; icon: any }) {
    const active = pathname === href;
    return (
      <Link
        href={href}
        onClick={() => setSidebarOpen(false)}
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
          active
            ? "bg-brand-50 text-brand-700"
            : "text-text-secondary hover:bg-surface-tertiary hover:text-text-primary"
        )}
      >
        <Icon className="h-4 w-4 shrink-0" />
        {label}
      </Link>
    );
  }

  return (
    <div className="min-h-screen bg-surface-secondary">
      <Navbar />
      <div className="container-page py-6">
        <div className="lg:flex gap-6">
          {/* Mobile toggle */}
          <button
            className="lg:hidden mb-4 btn-secondary btn-sm"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            <span className="ml-2">Menu</span>
          </button>

          {/* Sidebar */}
          <aside className={cn(
            "lg:w-56 shrink-0 space-y-6 mb-6 lg:mb-0",
            sidebarOpen ? "block" : "hidden lg:block"
          )}>
            <nav className="space-y-1">
              <p className="text-xs font-semibold text-text-tertiary uppercase tracking-wider px-3 mb-2">
                Menu Saya
              </p>
              {userLinks.map((link) => (
                <NavLink key={link.href} {...link} />
              ))}
            </nav>

            {isAdmin && (
              <nav className="space-y-1">
                <p className="text-xs font-semibold text-text-tertiary uppercase tracking-wider px-3 mb-2">
                  Administrasi
                </p>
                {adminLinks.map((link) => (
                  <NavLink key={link.href} {...link} />
                ))}
              </nav>
            )}
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
