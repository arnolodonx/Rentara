"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { SkeletonCard } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { formatRelative } from "@/lib/utils";
import { FileCheck, CheckCircle, XCircle, Eye, GraduationCap } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

type Verification = {
  id: string; status: string; documentType: string; storageKey: string;
  reviewNote?: string; createdAt: string;
  user: { id: string; name: string; email: string; studentId?: string; universityName?: string | null; university?: { name: string } };
};

type UnverifiedUser = {
  id: string;
  name: string;
  email: string;
  studentId?: string | null;
  universityName?: string | null;
  university?: { name: string } | null;
  createdAt: string;
};

const VALID_VERIFICATION_TABS = new Set(["PENDING", "APPROVED", "REJECTED"]);

function AdminVerificationsContent() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const rawStatus = searchParams.get("status") || "PENDING";
  const statusFilter = VALID_VERIFICATION_TABS.has(rawStatus) ? rawStatus : "PENDING";

  const [docs, setDocs] = useState<Verification[]>([]);
  const [unverifiedUsers, setUnverifiedUsers] = useState<UnverifiedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [modal, setModal] = useState<{ open: boolean; doc: Verification | null; action: "APPROVED" | "REJECTED" }>({ open: false, doc: null, action: "APPROVED" });
  const [previewDoc, setPreviewDoc] = useState<Verification | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/admin/verifications?page=${page}&limit=20&status=${statusFilter}`);
      const json = await res.json();
      setDocs(json.data?.verifications || []);
      setUnverifiedUsers(json.data?.unverifiedUsers || []);
      setTotalPages(json.data?.pagination?.totalPages || 1);
    } catch {
      toast({ type: "error", title: "Gagal memuat data verifikasi." });
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, toast]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  async function handleAction() {
    if (!modal.doc) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/admin/verifications/${modal.doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: modal.action, reviewNote }),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error?.message);
      }
      toast({ type: "success", title: modal.action === "APPROVED" ? "Verifikasi disetujui." : "Verifikasi ditolak." });
      setModal({ open: false, doc: null, action: "APPROVED" });
      fetchDocs();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Gagal memperbarui.";
      toast({ type: "error", title: message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Verifikasi Mahasiswa</h1>
        <p className="text-text-secondary mt-1">Tinjau dokumen verifikasi pengguna.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border-primary">
        {[{ label: "Menunggu", value: "PENDING" }, { label: "Disetujui", value: "APPROVED" }, { label: "Ditolak", value: "REJECTED" }].map((tab) => (
          <button
            key={tab.value}
            onClick={() => router.push(`/admin/verifications?status=${tab.value}`)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${statusFilter === tab.value ? "border-brand-600 text-brand-700" : "border-transparent text-text-secondary hover:text-text-primary"}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : docs.length === 0 ? (
        <EmptyState icon={<FileCheck className="h-12 w-12" strokeWidth={1.5} />} title="Tidak Ada Dokumen" description="Tidak ada dokumen verifikasi untuk ditinjau." />
      ) : (
        <div className="space-y-3">
          {docs.map((doc) => (
            <div key={doc.id} className="card p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-semibold text-text-primary">{doc.user.name}</p>
                  <p className="text-sm text-text-secondary">{doc.user.email}</p>
                  {(doc.user.university?.name || doc.user.universityName) && (
                    <p className="text-sm text-text-secondary flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4 text-brand-600 shrink-0" />
                      <span>{doc.user.university?.name || doc.user.universityName}</span>
                    </p>
                  )}
                  {doc.user.studentId && <p className="text-sm text-text-secondary">NIM: {doc.user.studentId}</p>}
                  <p className="text-xs text-text-tertiary">
                    Dokumen: {doc.documentType} · Diajukan {formatRelative(doc.createdAt)}
                  </p>
                  {doc.reviewNote && <p className="text-xs text-text-secondary italic">Catatan: {doc.reviewNote}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setPreviewDoc(doc)}
                  >
                    <Eye className="h-4 w-4 mr-1" /> Lihat Dokumen
                  </Button>
                  {doc.status === "PENDING" ? (
                    <>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => { setModal({ open: true, doc, action: "REJECTED" }); setReviewNote(""); }}
                      >
                        <XCircle className="h-4 w-4 mr-1" /> Tolak
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => { setModal({ open: true, doc, action: "APPROVED" }); setReviewNote(""); }}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" /> Setujui
                      </Button>
                    </>
                  ) : (
                    <span className={`text-sm font-medium ${doc.status === "APPROVED" ? "text-status-success-text" : "text-status-danger-text"}`}>
                      {doc.status === "APPROVED" ? "Disetujui" : "Ditolak"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} />}

      {statusFilter === "PENDING" && !loading && unverifiedUsers.length > 0 && (
        <div className="card overflow-hidden">
          <div className="p-4 sm:px-5 border-b border-border flex items-center justify-between gap-2 bg-orange-50/50">
            <div>
              <h2 className="text-sm font-semibold text-text-primary">
                Mahasiswa Belum Mengunggah Dokumen Verifikasi ({unverifiedUsers.length})
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Akun mahasiswa dengan status menunggu verifikasi identitas yang belum mengirim KTM/surat mahasiswa aktif.
              </p>
            </div>
            <Link
              href="/admin/users?role=USER&status=PENDING_VERIFICATION"
              className="text-xs font-medium text-brand-600 hover:underline shrink-0"
            >
              Lihat di Pengguna →
            </Link>
          </div>
          <div className="divide-y divide-border">
            {unverifiedUsers.map((u) => (
              <div key={u.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-text-primary text-sm">{u.name}</p>
                  <p className="text-xs text-text-secondary">{u.email}</p>
                  {(u.university?.name || u.universityName) && (
                    <p className="text-xs text-text-tertiary mt-0.5">
                      {u.university?.name || u.universityName}
                      {u.studentId ? ` · NIM ${u.studentId}` : ""}
                    </p>
                  )}
                </div>
                <span className="badge-warning self-start sm:self-center">Belum Verifikasi</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, doc: null, action: "APPROVED" })}
        title={modal.action === "APPROVED" ? "Setujui Verifikasi" : "Tolak Verifikasi"}
      >
        <div className="space-y-4">
          {modal.doc && (
            <div className="space-y-3">
              <div className="bg-surface-secondary rounded-xl p-3 text-sm">
                <p className="font-medium">{modal.doc.user.name}</p>
                <p className="text-text-secondary">{modal.doc.user.email}</p>
              </div>
              <div className="rounded-xl border border-border overflow-hidden bg-surface-secondary">
                <img
                  src={`/api/v1/admin/verifications/${modal.doc.id}/file`}
                  alt={`Dokumen verifikasi ${modal.doc.user.name}`}
                  className="w-full max-h-64 object-contain"
                />
              </div>
            </div>
          )}
          <Textarea
            label={modal.action === "APPROVED" ? "Catatan (opsional)" : "Alasan Penolakan"}
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            rows={3}
            placeholder={modal.action === "APPROVED" ? "Catatan opsional..." : "Jelaskan alasan penolakan..."}
          />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setModal({ open: false, doc: null, action: "APPROVED" })}>Batal</Button>
            <Button
              variant={modal.action === "APPROVED" ? "primary" : "danger"}
              onClick={handleAction}
              loading={saving}
            >
              {modal.action === "APPROVED" ? "Setujui" : "Tolak"}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        title={`Dokumen ${previewDoc?.documentType || ""} — ${previewDoc?.user.name || ""}`}
      >
        {previewDoc && (
          <div className="space-y-3">
            <div className="rounded-xl border border-border overflow-hidden bg-surface-secondary">
              <img
                src={`/api/v1/admin/verifications/${previewDoc.id}/file`}
                alt={`Dokumen verifikasi ${previewDoc.user.name}`}
                className="w-full max-h-[70vh] object-contain"
              />
            </div>
            <div className="text-xs text-text-secondary flex flex-wrap gap-x-4 gap-y-1">
              <span>Email: {previewDoc.user.email}</span>
              {previewDoc.user.studentId && <span>NIM: {previewDoc.user.studentId}</span>}
              {previewDoc.user.university && <span>Kampus: {previewDoc.user.university.name}</span>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function AdminVerificationsPage() {
  return (
    <Suspense fallback={<div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>}>
      <AdminVerificationsContent />
    </Suspense>
  );
}
