"use client";

import { Suspense, useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Bell, CheckCheck, MoreVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/modal";
import { SkeletonCard } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { useToast } from "@/components/ui/toast";
import {
  emitNotificationsUpdated,
  removeNotificationById,
} from "@/lib/notifications-sync";
import { formatRelative } from "@/lib/utils";
import { cn } from "@/lib/utils";
import Link from "next/link";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string;
  link?: string;
  readAt: string | null;
  createdAt: string;
};

function NotificationsContent() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const page = parseInt(searchParams.get("page") || "1", 10);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [unreadCount, setUnreadCount] = useState(0);
  const [markingAll, setMarkingAll] = useState(false);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Notification | null>(null);
  const [deleting, setDeleting] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/notifications?page=${page}&limit=20`);
      const json = await res.json();
      setNotifications(json.data?.notifications || []);
      setTotalPages(json.data?.pagination?.totalPages || 1);
      setUnreadCount(json.data?.unreadCount ?? 0);
    } catch {
      toast({ type: "error", title: "Gagal memuat notifikasi." });
    } finally {
      setLoading(false);
    }
  }, [page, toast]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  useEffect(() => {
    if (!menuOpenId) return;
    function handleOutsideClick(e: MouseEvent) {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpenId(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpenId(null);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpenId]);

  async function markAllRead() {
    setMarkingAll(true);
    try {
      const res = await fetch("/api/v1/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || "Gagal memperbarui notifikasi.");

      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() }))
      );
      const nextUnread = json.data?.unreadCount ?? 0;
      setUnreadCount(nextUnread);
      emitNotificationsUpdated({ unreadCount: nextUnread });
      toast({ type: "success", title: "Semua notifikasi ditandai telah dibaca." });
    } catch {
      toast({ type: "error", title: "Gagal memperbarui notifikasi." });
    } finally {
      setMarkingAll(false);
    }
  }

  async function markRead(id: string) {
    try {
      const res = await fetch("/api/v1/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: id }),
      });
      const json = await res.json();
      if (!res.ok) return;

      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      if (typeof json.data?.unreadCount === "number") {
        setUnreadCount(json.data.unreadCount);
        emitNotificationsUpdated({ unreadCount: json.data.unreadCount });
      }
    } catch { /* silent */ }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setDeleting(true);
    try {
      const res = await fetch(`/api/v1/notifications/${encodeURIComponent(targetId)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Gagal menghapus notifikasi.");
      }

      setNotifications((prev) => removeNotificationById(prev, targetId));
      const nextUnread =
        typeof json.data?.unreadCount === "number"
          ? json.data.unreadCount
          : notifications.filter((n) => n.id !== targetId && !n.readAt).length;
      setUnreadCount(nextUnread);
      emitNotificationsUpdated({ unreadCount: nextUnread });
      setDeleteTarget(null);
      toast({ type: "success", title: "Notifikasi berhasil dihapus." });
    } catch (err: unknown) {
      toast({
        type: "error",
        title: err instanceof Error ? err.message : "Gagal menghapus notifikasi.",
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Notifikasi</h1>
          <p className="text-text-secondary mt-1">
            {unreadCount > 0 ? `${unreadCount} belum dibaca` : "Semua sudah dibaca"}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="ghost" size="sm" onClick={markAllRead} loading={markingAll}>
            <CheckCheck className="h-4 w-4 mr-1" /> Tandai Semua Dibaca
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState icon={<Bell className="h-12 w-12" strokeWidth={1.5} />} title="Belum Ada Notifikasi" description="Anda belum memiliki notifikasi apapun." />
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => {
            const isMenuOpen = menuOpenId === n.id;
            const bodyBlock = (
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "w-2 h-2 rounded-full mt-1.5 shrink-0",
                    n.readAt ? "bg-transparent" : "bg-brand-500"
                  )}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-text-primary text-sm">{n.title}</p>
                  <p className="text-sm text-text-secondary mt-0.5">{n.body}</p>
                  <p className="text-xs text-text-tertiary mt-1">{formatRelative(n.createdAt)}</p>
                </div>
              </div>
            );

            return (
              <div
                key={n.id}
                className={cn(
                  "relative p-4 rounded-xl border transition-all duration-150 flex items-start justify-between gap-3",
                  isMenuOpen && "z-20",
                  n.readAt
                    ? "bg-white border-border hover:border-border-strong"
                    : "bg-brand-50 border-brand-200 hover:bg-brand-100/80"
                )}
              >
                {n.link ? (
                  <Link
                    href={n.link}
                    onClick={() => !n.readAt && markRead(n.id)}
                    className="flex-1 min-w-0 block"
                  >
                    {bodyBlock}
                  </Link>
                ) : (
                  <div
                    onClick={() => !n.readAt && markRead(n.id)}
                    className={cn("flex-1 min-w-0", !n.readAt && "cursor-pointer")}
                  >
                    {bodyBlock}
                  </div>
                )}

                <div
                  className="relative shrink-0"
                  ref={isMenuOpen ? menuContainerRef : undefined}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpenId((prev) => (prev === n.id ? null : n.id));
                    }}
                    aria-label="Opsi notifikasi"
                    aria-expanded={isMenuOpen}
                    aria-haspopup="menu"
                    className="p-1.5 rounded-lg text-text-tertiary hover:text-text-primary hover:bg-white/80 transition-colors"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>

                  {isMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Menu aksi notifikasi"
                      className="absolute right-0 mt-1.5 w-44 bg-white rounded-xl border border-border shadow-modal py-1 z-30 animate-fade-in"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpenId(null);
                          setDeleteTarget(n);
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm font-medium text-status-danger hover:bg-status-danger-bg transition-colors text-left"
                      >
                        <Trash2 className="h-4 w-4 text-status-danger shrink-0" />
                        <span>Hapus Notifikasi</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} />}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Hapus Notifikasi?"
        description="Apakah Anda yakin ingin menghapus notifikasi ini? Notifikasi yang sudah dihapus tidak dapat dikembalikan."
        confirmText="Ya, Hapus"
        cancelText="Batal"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>}>
      <NotificationsContent />
    </Suspense>
  );
}
