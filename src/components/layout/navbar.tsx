"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useState, useRef, useEffect } from "react";
import {
  Bell, Menu, X, User, ChevronDown,
  Package, LogOut, LayoutDashboard, Shield, Wallet, MessageSquare, Compass, HelpCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useOnboarding } from "@/components/onboarding/onboarding-provider";
import {
  NOTIFICATIONS_UPDATED_EVENT,
  type NotificationsUpdatedDetail,
} from "@/lib/notifications-sync";

export function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const { openOnboarding } = useOnboarding();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const user = session?.user;

  useEffect(() => {
    if (!user) {
      setUnreadNotifications(0);
      return;
    }
    let active = true;
    async function loadUnread() {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      try {
        const res = await fetch("/api/v1/notifications?limit=1");
        const json = await res.json();
        if (active && res.ok && json.data) {
          setUnreadNotifications(json.data.unreadCount ?? 0);
        }
      } catch { /* silent */ }
    }
    loadUnread();
    const timer = setInterval(loadUnread, 30000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadUnread();
      }
    };
    const handleNotificationsUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<NotificationsUpdatedDetail>).detail;
      if (typeof detail?.unreadCount === "number") {
        setUnreadNotifications(detail.unreadCount);
      } else {
        loadUnread();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleNotificationsUpdated);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleNotificationsUpdated);
    };
  }, [user, pathname]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-border">
      <div className="container-page">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-brand-700">
            <Package className="h-6 w-6" />
            <span>Rentara</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6">
            <Link
              href="/marketplace"
              className={cn("text-sm font-medium transition-colors hover:text-brand-600",
                pathname === "/marketplace" ? "text-brand-600" : "text-text-secondary"
              )}
            >
              Marketplace
            </Link>
            {user && (
              <Link
                href="/products/new"
                className="text-sm font-medium text-text-secondary hover:text-brand-600 transition-colors"
              >
                Sewakan Barang
              </Link>
            )}
          </nav>

          {/* Desktop right */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <Link
                  href="/notifications"
                  className="p-2 rounded-lg hover:bg-surface-tertiary transition-colors relative"
                  aria-label="Notifikasi"
                >
                  <Bell className="h-5 w-5 text-text-secondary" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-600 text-white text-[10px] font-semibold inline-flex items-center justify-center">
                      {unreadNotifications > 99 ? "99+" : unreadNotifications}
                    </span>
                  )}
                </Link>
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    aria-expanded={dropdownOpen}
                    aria-haspopup="menu"
                    className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-surface-tertiary transition-colors"
                  >
                    <UserAvatar src={user.image} name={user.name} size="sm" />
                    <span className="text-sm font-medium text-text-primary max-w-[120px] truncate">
                      {user.name}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-text-tertiary transition-transform duration-150",
                        dropdownOpen && "rotate-180"
                      )}
                    />
                  </button>
                  {dropdownOpen && (
                    <div
                      role="menu"
                      aria-label="Menu akun pengguna"
                      className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] bg-white rounded-xl border border-border shadow-modal z-50 overflow-hidden animate-fade-in"
                    >
                      {/* Profile Info Header */}
                      <div className="px-4 py-3 border-b border-border flex items-center gap-3 bg-surface-secondary/40">
                        <UserAvatar src={user.image} name={user.name} size="md" />
                        <div className="min-w-0 flex-1 flex flex-col">
                          <p className="text-sm font-semibold text-text-primary truncate leading-tight">
                            {user.name}
                          </p>
                          <p className="text-xs text-text-secondary truncate mt-0.5 leading-tight">
                            {user.email}
                          </p>
                        </div>
                      </div>

                      {/* Navigation Links */}
                      <div className="p-1.5 space-y-0.5">
                        {[
                          { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
                          { href: "/my-products", label: "Produk Saya", icon: Package },
                          { href: "/earnings", label: "Pendapatan", icon: Wallet },
                          { href: "/messages", label: "Pesan", icon: MessageSquare },
                          { href: "/nearby", label: "Sekitar Saya", icon: Compass },
                          { href: "/profile", label: "Profil", icon: User },
                        ].map((item) => {
                          const isActive = pathname === item.href;
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              role="menuitem"
                              onClick={() => setDropdownOpen(false)}
                              className={cn(
                                "flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                                isActive
                                  ? "bg-brand-50 text-brand-700"
                                  : "text-text-secondary hover:bg-surface-secondary hover:text-text-primary"
                              )}
                            >
                              <Icon
                                className={cn(
                                  "h-4 w-4 shrink-0",
                                  isActive ? "text-brand-600" : "text-text-tertiary"
                                )}
                              />
                              <span className="truncate">{item.label}</span>
                            </Link>
                          );
                        })}

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setDropdownOpen(false);
                            openOnboarding();
                          }}
                          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm font-medium text-text-secondary hover:bg-surface-secondary hover:text-text-primary transition-colors text-left"
                        >
                          <HelpCircle className="h-4 w-4 shrink-0 text-text-tertiary" />
                          <span className="truncate">Panduan Penggunaan</span>
                        </button>

                        {user.role === "ADMIN" && (
                          <>
                            <div className="my-1.5 border-t border-border" />
                            <Link
                              href="/admin"
                              role="menuitem"
                              onClick={() => setDropdownOpen(false)}
                              className={cn(
                                "flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                                pathname === "/admin"
                                  ? "bg-brand-50 text-brand-700"
                                  : "text-brand-600 hover:bg-brand-50/70"
                              )}
                            >
                              <Shield className="h-4 w-4 shrink-0 text-brand-600" />
                              <span className="truncate">Admin Dashboard</span>
                            </Link>
                          </>
                        )}
                      </div>

                      {/* Logout Section */}
                      <div className="border-t border-border p-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setDropdownOpen(false);
                            signOut({ callbackUrl: "/" });
                          }}
                          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm font-medium text-status-danger hover:bg-status-danger-bg transition-colors text-left"
                        >
                          <LogOut className="h-4 w-4 shrink-0 text-status-danger" />
                          <span>Keluar</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link href="/login" className="btn-ghost text-sm px-4 py-2">
                  Masuk
                </Link>
                <Link href="/register" className="btn-primary text-sm px-4 py-2.5 inline-flex items-center gap-2 rounded-lg font-medium">
                  Daftar
                </Link>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-surface-tertiary"
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-white animate-fade-in">
          <div className="container-page py-4 space-y-2">
            <Link href="/marketplace" className="block py-2.5 text-[0.9375rem] font-medium text-text-primary">Marketplace</Link>
            {user ? (
              <>
                <div className="flex items-center gap-3 pb-2 mb-1 border-b border-border">
                  <UserAvatar src={user.image} name={user.name} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text-primary truncate">{user.name}</p>
                    <p className="text-xs text-text-tertiary truncate">{user.email}</p>
                  </div>
                </div>
                <Link href="/products/new" className="block py-2.5 text-[0.9375rem] font-medium text-text-primary">Sewakan Barang</Link>
                <Link href="/dashboard" className="block py-2.5 text-[0.9375rem] font-medium text-text-primary">Dashboard</Link>
                <Link href="/my-products" className="block py-2.5 text-[0.9375rem] font-medium text-text-primary">Produk Saya</Link>
                <Link href="/earnings" className="block py-2.5 text-[0.9375rem] font-medium text-text-primary">Pendapatan</Link>
                <Link href="/messages" className="block py-2.5 text-[0.9375rem] font-medium text-text-primary">Pesan</Link>
                <Link href="/nearby" className="block py-2.5 text-[0.9375rem] font-medium text-text-primary">Sekitar Saya</Link>
                <Link href="/notifications" className="block py-2.5 text-[0.9375rem] font-medium text-text-primary">Notifikasi</Link>
                <Link href="/profile" className="block py-2.5 text-[0.9375rem] font-medium text-text-primary">Profil</Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openOnboarding();
                  }}
                  className="block py-2.5 text-[0.9375rem] font-medium text-brand-600 w-full text-left"
                >
                  Panduan Penggunaan
                </button>
                {user.role === "ADMIN" && (
                  <Link href="/admin" className="block py-2.5 text-[0.9375rem] font-medium text-brand-600">Admin Dashboard</Link>
                )}
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="block py-2.5 text-[0.9375rem] font-medium text-status-danger w-full text-left"
                >
                  Keluar
                </button>
              </>
            ) : (
              <div className="flex gap-3 pt-2">
                <Link href="/login" className="btn-secondary flex-1 text-center">Masuk</Link>
                <Link href="/register" className="btn-primary flex-1 text-center">Daftar</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
