"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  LayoutDashboard, Package, CalendarCheck, ShoppingBag, Wallet, CreditCard,
  MessageSquare, Compass, Bell, User, Shield, Users, FileCheck, AlertTriangle,
  ClipboardList, Menu, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Navbar } from "@/components/layout/navbar";
import {
  NOTIFICATIONS_UPDATED_EVENT,
  type NotificationsUpdatedDetail,
} from "@/lib/notifications-sync";
import { useEffect, useState } from "react";

const userLinks = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/my-products", label: "Produk Saya", icon: Package },
  { href: "/owner-bookings", label: "Pesanan Masuk", icon: CalendarCheck },
  { href: "/earnings", label: "Pendapatan", icon: Wallet },
  { href: "/my-rentals", label: "Kelola Sewa", icon: ShoppingBag },
  { href: "/nearby", label: "Sekitar Saya", icon: Compass },
  { href: "/messages", label: "Pesan", icon: MessageSquare },
  { href: "/notifications", label: "Notifikasi", icon: Bell },
  { href: "/profile", label: "Profil", icon: User },
];

const adminLinks = [
  { href: "/admin", label: "Overview", icon: Shield },
  { href: "/admin/users", label: "Pengguna", icon: Users },
  { href: "/admin/verifications", label: "Verifikasi", icon: FileCheck },
  { href: "/admin/products", label: "Moderasi Produk", icon: Package },
  { href: "/admin/disputes", label: "Sengketa", icon: AlertTriangle },
  { href: "/admin/payments", label: "Simulasi Pembayaran", icon: CreditCard },
  { href: "/admin/audit-logs", label: "Audit Log", icon: ClipboardList },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const isAdmin = session?.user?.role === "ADMIN";

  useEffect(() => {
    if (!session?.user) return;
    let active = true;
    async function loadUnread() {
      try {
        const [msgRes, notifRes] = await Promise.all([
          fetch("/api/v1/messages"),
          fetch("/api/v1/notifications?limit=1"),
        ]);
        const [msgJson, notifJson] = await Promise.all([
          msgRes.json(),
          notifRes.json(),
        ]);
        if (active && msgRes.ok && msgJson.data) {
          setUnreadMessages(msgJson.data.totalUnread ?? 0);
        }
        if (active && notifRes.ok && notifJson.data) {
          setUnreadNotifications(notifJson.data.unreadCount ?? 0);
        }
      } catch { /* silent */ }
    }
    loadUnread();
    const timer = setInterval(loadUnread, 15000);
    const handleNotificationsUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<NotificationsUpdatedDetail>).detail;
      if (typeof detail?.unreadCount === "number") {
        setUnreadNotifications(detail.unreadCount);
      } else {
        loadUnread();
      }
    };
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleNotificationsUpdated);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleNotificationsUpdated);
    };
  }, [session?.user, pathname]);

  function NavLink({ href, label, icon: Icon, tourId }: { href: string; label: string; icon: any; tourId?: string }) {
    const active = pathname === href;
    const badgeCount =
      href === "/messages"
        ? unreadMessages
        : href === "/notifications"
        ? unreadNotifications
        : 0;
    return (
      <Link
        href={href}
        data-tour={tourId}
        onClick={() => setSidebarOpen(false)}
        className={cn(
          "flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
          active
            ? "bg-brand-50 text-brand-700"
            : "text-text-secondary hover:bg-surface-tertiary hover:text-text-primary"
        )}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon className="h-4 w-4 shrink-0" />
          <span className="truncate">{label}</span>
        </span>
        {badgeCount > 0 && (
          <span className="px-1.5 py-0.5 min-w-[20px] text-center rounded-full bg-brand-600 text-white text-[11px] font-semibold">
            {badgeCount}
          </span>
        )}
      </Link>
    );
  }

  return (
    <div className="min-h-screen bg-surface-secondary">
      <Navbar />
      <div className="container-page py-6">
        <div className="lg:flex lg:items-start gap-6 lg:gap-8">
          {/* Mobile toggle */}
          <button
            data-tour="mobile-menu-toggle"
            className="lg:hidden mb-4 btn-secondary btn-sm"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            <span className="ml-2">Menu</span>
          </button>

          {/* Sidebar */}
          <aside className={cn(
            "lg:w-60 shrink-0 space-y-6 mb-6 lg:mb-0",
            sidebarOpen ? "block" : "hidden lg:block"
          )}>
            <nav className="space-y-1">
              <p className="text-xs font-semibold text-text-tertiary uppercase tracking-wider px-3 mb-2">
                Menu Saya
              </p>
              {userLinks.map((link) => {
                const tourId =
                  link.href === "/dashboard"
                    ? "nav-dashboard"
                    : link.href === "/my-products"
                    ? "nav-my-products"
                    : link.href === "/owner-bookings"
                    ? "nav-orders-group"
                    : undefined;
                return <NavLink key={link.href} {...link} tourId={tourId} />;
              })}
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
