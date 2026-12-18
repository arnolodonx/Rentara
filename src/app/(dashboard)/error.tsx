"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard route error:", error);
  }, [error]);

  return (
    <div className="py-12 px-4 flex items-center justify-center">
      <div className="card max-w-md w-full p-6 text-center space-y-4">
        <div className="mx-auto w-11 h-11 rounded-full bg-status-danger-bg text-status-danger-text flex items-center justify-center">
          <AlertCircle className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-text-primary">Gagal Memuat Halaman Dashboard</h2>
          <p className="text-sm text-text-secondary">
            Terjadi gangguan saat mengambil data dashboard. Silakan coba muat ulang halaman ini.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 justify-center">
          <Button size="sm" onClick={reset} leftIcon={<RefreshCw className="h-4 w-4" />}>
            Coba Lagi
          </Button>
          <Link
            href="/dashboard"
            className="btn-secondary text-sm inline-flex items-center gap-1.5"
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
