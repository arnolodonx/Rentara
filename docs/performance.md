# Catatan Optimasi Performa Rentara

Dokumen ini merangkum optimasi performa yang sudah diterapkan pada aplikasi Rentara:

1. **Optimasi Build & Bundle (`next.config.mjs`)**
   - `experimental.optimizePackageImports` untuk `lucide-react`, `date-fns`, dan `date-fns-tz`.
   - Kompresi HTTP (`compress: true`), format gambar modern (`avif`, `webp`), dan penghapusan header `X-Powered-By`.
   - Security headers standar (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

2. **Lazy Loading & Pengurangan Runtime JS**
   - `LocationPickerModal` dimuat secara dinamis (`next/dynamic`, `ssr: false`) hanya ketika user membuka modal peta di `/profile`.
   - Menghapus `<style jsx>` pada `Navbar` sehingga runtime `styled-jsx` tidak ikut dibundle di setiap halaman.

3. **Polling & Caching Cerdas**
   - Polling notifikasi di `Navbar` otomatis berhenti saat tab browser tidak aktif (`document.visibilityState`).
   - Endpoint publik semi-statis (`/api/v1/categories`, `/api/v1/universities`) menggunakan `Cache-Control: public, s-maxage=..., stale-while-revalidate=...`.
   - Endpoint `/api/v1/health` selalu memakai `Cache-Control: no-store`.

4. **Perceived Speed & Animasi Ringan**
   - Animasi loading `BrandLoader` pada `src/app/(main)/loading.tsx`.
   - Loading skeleton shimmer di seluruh route dashboard dan detail produk.
   - Semua animasi mematuhi preferensi aksesibilitas `prefers-reduced-motion`.
