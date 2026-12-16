"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { SkeletonCard } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";
import { Users, Search, Shield } from "lucide-react";

type AccountStatus = "ACTIVE" | "PENDING_VERIFICATION" | "SUSPENDED" | "DEACTIVATED";
type Role = "USER" | "ADMIN";

type User = {
  id: string; name: string; email: string; role: Role; status: AccountStatus;
  phone?: string; createdAt: string; university?: { name: string };
};

function AdminUsersContent() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const roleFilter = searchParams.get("role") || "";
  const statusFilter = searchParams.get("status") || "";
  const urlSearch = searchParams.get("search") || "";

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState(urlSearch);

  useEffect(() => {
    setSearch(urlSearch);
  }, [urlSearch]);

  const updateFilterParams = useCallback(
    (updates: Record<string, string>, replace = false) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([k, v]) => {
        if (v) params.set(k, v);
        else params.delete(k);
      });
      params.delete("page");
      const qs = params.toString();
      const target = qs ? `/admin/users?${qs}` : "/admin/users";
      if (replace) router.replace(target);
      else router.push(target);
    },
    [router, searchParams]
  );

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === urlSearch) return;
    const t = setTimeout(() => {
      updateFilterParams({ search: trimmed }, true);
    }, 250);
    return () => clearTimeout(t);
  }, [search, urlSearch, updateFilterParams]);

  const [actionModal, setActionModal] = useState<{ open: boolean; user: User | null }>({ open: false, user: null });
  const [newStatus, setNewStatus] = useState<AccountStatus>("ACTIVE");
  const [actionNote, setActionNote] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (urlSearch) params.set("search", urlSearch);
      if (roleFilter) params.set("role", roleFilter);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/v1/admin/users?${params}`);
      const json = await res.json();
      setUsers(json.data?.users || []);
      setTotalPages(json.data?.pagination?.totalPages || 1);
    } catch {
      toast({ type: "error", title: "Gagal memuat pengguna." });
    } finally {
      setLoading(false);
    }
  }, [page, urlSearch, roleFilter, statusFilter, toast]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  async function handleStatusUpdate() {
    if (!actionModal.user) return;
    setSaving(true);
    try {
      const res = await fetch("/api/v1/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: actionModal.user.id, status: newStatus, note: actionNote }),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error?.message);
      }
      toast({ type: "success", title: "Status pengguna diperbarui." });
      setActionModal({ open: false, user: null });
      fetchUsers();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Gagal memperbarui.";
      toast({ type: "error", title: message });
    } finally {
      setSaving(false);
    }
  }

  const statusColors: Record<AccountStatus, string> = {
    ACTIVE: "text-status-success-text",
    PENDING_VERIFICATION: "text-status-warning-text",
    SUSPENDED: "text-status-danger-text",
    DEACTIVATED: "text-text-tertiary",
  };
  const statusLabels: Record<AccountStatus, string> = {
    ACTIVE: "Aktif", PENDING_VERIFICATION: "Menunggu Verifikasi", SUSPENDED: "Ditangguhkan", DEACTIVATED: "Nonaktif",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Pengguna</h1>
        <p className="text-text-secondary mt-1">Kelola semua akun pengguna Rentara.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-tertiary" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau email..."
            className="input-field pl-9 w-full"
          />
        </div>
        <Select
          value={roleFilter}
          onChange={(e) => updateFilterParams({ role: e.target.value })}
          placeholder="Semua Role"
          options={[
            { value: "", label: "Semua Role" },
            { value: "USER", label: "User" },
            { value: "ADMIN", label: "Admin" },
          ]}
        />
        <Select
          value={statusFilter}
          onChange={(e) => updateFilterParams({ status: e.target.value })}
          placeholder="Semua Status"
          options={[
            { value: "", label: "Semua Status" },
            { value: "ACTIVE", label: "Aktif" },
            { value: "PENDING_VERIFICATION", label: "Pending Verifikasi" },
            { value: "SUSPENDED", label: "Ditangguhkan" },
            { value: "DEACTIVATED", label: "Nonaktif" },
          ]}
        />
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : users.length === 0 ? (
        <EmptyState icon={<Users className="h-12 w-12" strokeWidth={1.5} />} title="Tidak Ada Pengguna" description="Tidak ada pengguna yang sesuai filter." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-primary bg-surface-secondary">
                  <th className="px-4 py-3 text-left font-medium text-text-secondary">Nama</th>
                  <th className="px-4 py-3 text-left font-medium text-text-secondary">Email</th>
                  <th className="px-4 py-3 text-left font-medium text-text-secondary">Role</th>
                  <th className="px-4 py-3 text-left font-medium text-text-secondary">Status</th>
                  <th className="px-4 py-3 text-left font-medium text-text-secondary">Bergabung</th>
                  <th className="px-4 py-3 text-right font-medium text-text-secondary">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-primary">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-secondary/50">
                    <td className="px-4 py-3 font-medium text-text-primary">{u.name}</td>
                    <td className="px-4 py-3 text-text-secondary">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={u.role === "ADMIN" ? "font-semibold text-brand-700" : "text-text-secondary"}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${statusColors[u.status]}`}>{statusLabels[u.status]}</span>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      {u.role !== "ADMIN" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => { setActionModal({ open: true, user: u }); setNewStatus(u.status); setActionNote(""); }}
                        >
                          <Shield className="h-3 w-3 mr-1" /> Kelola
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} />}

      {/* Action Modal */}
      <Modal open={actionModal.open} onClose={() => setActionModal({ open: false, user: null })} title={`Kelola: ${actionModal.user?.name}`}>
        <div className="space-y-4">
          <div className="bg-surface-secondary rounded-xl p-3 text-sm space-y-1">
            <p><span className="text-text-secondary">Email:</span> {actionModal.user?.email}</p>
            <p><span className="text-text-secondary">Status saat ini:</span> {actionModal.user?.status && statusLabels[actionModal.user.status]}</p>
          </div>
          <Select
            label="Status Baru"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as AccountStatus)}
            options={[
              { value: "ACTIVE", label: "Aktifkan" },
              { value: "SUSPENDED", label: "Tangguhkan" },
              { value: "DEACTIVATED", label: "Nonaktifkan" },
            ]}
          />
          <div>
            <label className="label">Catatan (opsional)</label>
            <input className="input-field mt-1 w-full" value={actionNote} onChange={(e) => setActionNote(e.target.value)} placeholder="Alasan perubahan status..." />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setActionModal({ open: false, user: null })}>Batal</Button>
            <Button onClick={handleStatusUpdate} loading={saving}>Simpan</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>}>
      <AdminUsersContent />
    </Suspense>
  );
}
