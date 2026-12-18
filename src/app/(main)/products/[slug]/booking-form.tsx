"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { formatRupiah, calculateRentalDays } from "@/lib/utils";
import { Calendar } from "lucide-react";
import Link from "next/link";

interface BookingFormProps {
  productId: string;
  pricePerDay: number;
  depositAmount: number;
  ownerId: string;
}

export function BookingForm({ productId, pricePerDay, depositAmount, ownerId }: BookingFormProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [note, setNote] = useState("");

  if (!session?.user) {
    return (
      <div className="text-center py-4">
        <p className="text-body text-text-secondary mb-3">
          Masuk untuk mengajukan sewa
        </p>
        <Link href="/login" className="btn-primary w-full inline-flex items-center justify-center">
          Masuk
        </Link>
      </div>
    );
  }

  if (session.user.id === ownerId) {
    return (
      <div className="text-center py-4">
        <p className="text-body text-text-secondary">Ini adalah produk Anda.</p>
      </div>
    );
  }

  const days = startDate && endDate ? calculateRentalDays(new Date(startDate), new Date(endDate)) : 0;
  const subtotal = days > 0 ? pricePerDay * days : 0;
  const serviceFee = subtotal > 0 ? Math.max(Math.round(subtotal * 0.05), 1000) : 0;
  const total = subtotal + serviceFee;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!startDate || !endDate) {
      toast({ type: "error", title: "Pilih tanggal mulai dan selesai" });
      return;
    }
    if (days <= 0) {
      toast({ type: "error", title: "Tanggal selesai harus setelah tanggal mulai" });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          startAt: new Date(startDate).toISOString(),
          endAt: new Date(endDate).toISOString(),
          renterNote: note || undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast({ type: "error", title: "Gagal membuat booking", description: data.error?.message });
        return;
      }

      toast({ type: "success", title: "Booking berhasil dibuat!", description: "Menunggu persetujuan pemilik." });
      router.push(`/bookings/${data.data.id}`);
    } catch {
      toast({ type: "error", title: "Terjadi kesalahan" });
    } finally {
      setLoading(false);
    }
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="booking-start-date" className="label">Mulai Sewa</label>
          <input
            id="booking-start-date"
            type="date"
            value={startDate}
            onChange={(e) => {
              const nextStart = e.target.value;
              setStartDate(nextStart);
              if (endDate && nextStart && endDate <= nextStart) {
                setEndDate("");
              }
            }}
            min={today}
            className="input-field"
            required
          />
        </div>
        <div>
          <label htmlFor="booking-end-date" className="label">Selesai Sewa</label>
          <input
            id="booking-end-date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            min={startDate || today}
            className="input-field"
            required
          />
        </div>
      </div>

      <p className="text-xs text-text-tertiary">
        Rentang tanggal bersifat setengah terbuka [Mulai, Selesai) — pengembalian dilakukan pada tanggal selesai.
      </p>

      {days > 0 && (
        <div className="bg-surface-secondary rounded-lg p-3 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-text-secondary">{formatRupiah(pricePerDay)} × {days} hari</span>
            <span>{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Biaya layanan (5%)</span>
            <span>{formatRupiah(serviceFee)}</span>
          </div>
          {depositAmount > 0 && (
            <div className="flex justify-between text-text-tertiary">
              <span>Deposit (dikembalikan)</span>
              <span>{formatRupiah(depositAmount)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold pt-1.5 border-t border-border">
            <span>Total Pembayaran</span>
            <span className="text-brand-700">{formatRupiah(total)}</span>
          </div>
        </div>
      )}

      <Textarea
        label="Catatan untuk pemilik (opsional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={1000}
        placeholder="Contoh: Digunakan untuk kegiatan kampus tanggal..."
      />

      <Button type="submit" loading={loading} className="w-full" leftIcon={<Calendar className="h-4 w-4" />}>
        Ajukan Sewa
      </Button>
    </form>
  );
}
