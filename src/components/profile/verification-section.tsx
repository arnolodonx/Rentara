"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock, FileCheck, Upload, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { formatRelative } from "@/lib/utils";

type VerificationDoc = {
  id: string;
  documentType: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

const DOC_TYPES = [
  { value: "KTM", label: "Kartu Tanda Mahasiswa (KTM)" },
  { value: "SURAT_AKTIF", label: "Surat Keterangan Mahasiswa Aktif" },
];

export function VerificationSection({ accountStatus }: { accountStatus: string }) {
  const { toast } = useToast();
  const [docs, setDocs] = useState<VerificationDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [documentType, setDocumentType] = useState("KTM");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDocs = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/me/verification");
      const json = await res.json();
      if (res.ok && Array.isArray(json.data)) {
        setDocs(json.data);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  const hasPending = docs.some((d) => d.status === "PENDING");
  const latestDoc = docs[0];

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      toast({ type: "error", title: "Pilih file dokumen terlebih dahulu." });
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("documentType", documentType);

      const res = await fetch("/api/v1/me/verification", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          type: "error",
          title: "Gagal mengunggah dokumen",
          description: json.error?.message,
        });
        return;
      }

      toast({
        type: "success",
        title: "Dokumen verifikasi terkirim",
        description: "Admin akan meninjau dokumen Anda secepatnya.",
      });
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      fetchDocs();
    } catch {
      toast({ type: "error", title: "Terjadi kesalahan saat mengunggah dokumen." });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-h4 flex items-center gap-2">
            <FileCheck className="h-5 w-5 text-brand-600" />
            Verifikasi Identitas Mahasiswa
          </h2>
          <p className="text-caption text-text-secondary mt-1">
            Unggah foto KTM atau surat mahasiswa aktif agar akun Anda terverifikasi untuk menyewa dan menyewakan barang.
          </p>
        </div>
        {accountStatus === "ACTIVE" ? (
          <span className="badge-success shrink-0">Terverifikasi</span>
        ) : hasPending ? (
          <span className="badge-warning shrink-0">Sedang Ditinjau</span>
        ) : (
          <span className="badge-neutral shrink-0">Belum Terverifikasi</span>
        )}
      </div>

      {loading ? (
        <div className="skeleton h-16 rounded-lg" />
      ) : (
        <>
          {latestDoc && (
            <div className="rounded-lg border border-border bg-surface-secondary/70 p-3.5 text-sm space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-text-primary">
                  Pengajuan terakhir: {latestDoc.documentType}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium">
                  {latestDoc.status === "APPROVED" && (
                    <span className="text-status-success flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Disetujui
                    </span>
                  )}
                  {latestDoc.status === "PENDING" && (
                    <span className="text-status-warning flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> Menunggu Review
                    </span>
                  )}
                  {latestDoc.status === "REJECTED" && (
                    <span className="text-status-danger flex items-center gap-1">
                      <XCircle className="h-3.5 w-3.5" /> Ditolak
                    </span>
                  )}
                </span>
              </div>
              <p className="text-xs text-text-tertiary">
                Diajukan {formatRelative(latestDoc.createdAt)}
              </p>
              {latestDoc.reviewNote && (
                <p className="text-xs text-text-secondary italic">
                  Catatan admin: {latestDoc.reviewNote}
                </p>
              )}
            </div>
          )}

          {accountStatus !== "ACTIVE" && !hasPending && (
            <form onSubmit={handleUpload} className="space-y-3 pt-1">
              <Select
                label="Jenis Dokumen"
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                options={DOC_TYPES}
              />
              <div>
                <label className="label">Foto Dokumen (JPG, PNG, WEBP · Maks. 5 MB)</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="input-field py-2 text-sm"
                />
              </div>
              <Button type="submit" loading={uploading} disabled={!selectedFile}>
                <Upload className="h-4 w-4" />
                Kirim Dokumen Verifikasi
              </Button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
