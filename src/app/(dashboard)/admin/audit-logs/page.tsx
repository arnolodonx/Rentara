"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { SkeletonCard } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils";
import { ClipboardList } from "lucide-react";
import { Select } from "@/components/ui/select";

type AuditLog = {
  id: string; action: string; entityType: string; entityId: string;
  metadata?: Record<string, unknown>; ipAddress?: string; createdAt: string;
  actor: { id: string; name: string; email: string };
};

const ENTITY_TYPES = [
  { value: "User", label: "User" },
  { value: "Product", label: "Product" },
  { value: "Booking", label: "Booking" },
  { value: "Dispute", label: "Dispute" },
  { value: "Payment", label: "Payment" },
  { value: "VerificationDocument", label: "VerificationDocument" },
];

function AdminAuditLogsContent() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const page = parseInt(searchParams.get("page") || "1", 10);

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [entityTypeFilter, setEntityTypeFilter] = useState("");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "50" });
      if (entityTypeFilter) params.set("entityType", entityTypeFilter);
      const res = await fetch(`/api/v1/admin/audit-logs?${params}`);
      const json = await res.json();
      setLogs(json.data?.logs || []);
      setTotalPages(json.data?.pagination?.totalPages || 1);
    } catch {
      toast({ type: "error", title: "Gagal memuat audit log." });
    } finally {
      setLoading(false);
    }
  }, [page, entityTypeFilter, toast]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Audit Log</h1>
        <p className="text-text-secondary mt-1">Riwayat semua tindakan admin pada platform.</p>
      </div>

      <div className="flex gap-3">
        <Select
          value={entityTypeFilter}
          onChange={(e) => setEntityTypeFilter(e.target.value)}
          placeholder="Semua Tipe"
          options={[{ value: "", label: "Semua Tipe" }, ...ENTITY_TYPES]}
        />
      </div>

      {loading ? (
        <div className="space-y-2">{Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : logs.length === 0 ? (
        <EmptyState icon={<ClipboardList className="h-12 w-12" strokeWidth={1.5} />} title="Tidak Ada Log" description="Belum ada tindakan admin yang tercatat." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-primary bg-surface-secondary">
                  <th className="px-4 py-3 text-left font-medium text-text-secondary">Waktu</th>
                  <th className="px-4 py-3 text-left font-medium text-text-secondary">Admin</th>
                  <th className="px-4 py-3 text-left font-medium text-text-secondary">Tindakan</th>
                  <th className="px-4 py-3 text-left font-medium text-text-secondary">Entitas</th>
                  <th className="px-4 py-3 text-left font-medium text-text-secondary">ID Entitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-primary">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-secondary/50">
                    <td className="px-4 py-3 text-text-secondary whitespace-nowrap">{formatDateTime(log.createdAt)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-text-primary">{log.actor.name}</p>
                      <p className="text-xs text-text-tertiary">{log.actor.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <code className="text-xs bg-surface-secondary px-1.5 py-0.5 rounded font-mono">{log.action}</code>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{log.entityType}</td>
                    <td className="px-4 py-3 font-mono text-xs text-text-tertiary">{log.entityId.slice(0, 12)}…</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} />}
    </div>
  );
}

export default function AdminAuditLogsPage() {
  return (
    <Suspense fallback={<div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>}>
      <AdminAuditLogsContent />
    </Suspense>
  );
}
