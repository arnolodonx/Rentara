import { Package } from "lucide-react";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-surface-secondary px-4 py-8">
      <Link href="/" className="flex items-center gap-2 font-bold text-2xl text-brand-700 mb-8">
        <Package className="h-7 w-7" />
        <span>Rentara</span>
      </Link>
      <div className="w-full max-w-md">
        {children}
      </div>
      <p className="text-caption text-text-tertiary mt-8 text-center">
        Platform simulasi untuk keperluan akademik.
      </p>
    </div>
  );
}
