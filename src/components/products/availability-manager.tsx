"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";

type AvailabilityBlock = {
  id: string;
  startAt: string;
  endAt: string;
  reason?: string | null;
};

export function AvailabilityBlockManager({ productId }: { productId: string }) {
  const { toast } = useToast();
  const [blocks, setBlocks] = useState<AvailabilityBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  const loadBlocks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/products/${productId}/availability`);
      const json = await res.json();
      if (res.ok && Array.isArray(json.data)) {
        setBlocks(json.data);
      }
    } catch {
      // ignore load failure silently
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadBlocks();
  }, [loadBlocks]);

  async function handleAddBlock() {
    if (!startDate || !endDate) {
      toast({ type: "error", title: "Pilih tanggal mulai dan selesai blokir." });
      return;
    }

    const startIso = new Date(`${startDate}T00:00:00.000Z`).toISOString();
    const endIso = new Date(`${endDate}T23:59:59.000Z`).toISOString();
    if (new Date(endIso) <= new Date(startIso)) {
      toast({ type: "error", title: "Tanggal selesai harus setelah tanggal mulai." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/products/${productId}/availability`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startAt: startIso,
          endAt: endIso,
          reason: reason.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Gagal menambahkan blok jadwal.");
      }

      setBlocks((prev) => [...prev, json.data]);
      setStartDate("");
      setEndDate("");
      setReason("");
      toast({ type: "success", title: "Tanggal tidak tersedia berhasil ditambahkan." });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menambahkan blok jadwal.";
      toast({ type: "error", title: msg });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteBlock(blockId: string) {
    setDeletingId(blockId);
    try {
      const res = await fetch(`/api/v1/products/${productId}/availability/${blockId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("Gagal menghapus blok jadwal.");
      }
      setBlocks((prev) => prev.filter((b) => b.id !== blockId));
      toast({ type: "success", title: "Blok jadwal dihapus." });
    } catch {
      toast({ type: "error", title: "Gagal menghapus blok jadwal." });
    } finally {
      setDeletingId(null);
    }
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="card p-4 space-y-4">
      <div>
        <h2 className="font-semibold text-text-primary flex items-center gap-2">
          <CalendarOff className="h-4 w-4 text-brand-600" />
          Blokir Tanggal Ketersediaan
        </h2>
        <p className="text-caption text-text-secondary mt-0.5">
          Tandai tanggal saat barang sedang dipakai pribadi atau dalam perawatan agar tidak dapat dipesan.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <Input
          label="Mulai Blokir"
          type="date"
          min={today}
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
        <Input
          label="Selesai Blokir"
          type="date"
          min={startDate || today}
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
        <Input
          label="Alasan (Opsional)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Contoh: Dipakai lomba"
        />
      </div>

      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={handleAddBlock}
        loading={submitting}
      >
        <Plus className="h-4 w-4 mr-1" />
        Tambah Blok Tanggal
      </Button>

      {loading ? (
        <div className="skeleton h-12 rounded-lg" />
      ) : blocks.length === 0 ? (
        <p className="text-xs text-text-tertiary">Belum ada tanggal yang diblokir.</p>
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border">
          {blocks.map((block) => (
            <div key={block.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="font-medium text-text-primary">
                  {formatDate(block.startAt)} – {formatDate(block.endAt)}
                </p>
                {block.reason && (
                  <p className="text-xs text-text-secondary truncate">{block.reason}</p>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                loading={deletingId === block.id}
                onClick={() => handleDeleteBlock(block.id)}
                aria-label="Hapus blok tanggal"
              >
                <Trash2 className="h-4 w-4 text-status-danger" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
