# SYSTEM DESIGN DOCUMENT (SDD)

Rentara \| Architecture & Application Design

Produk: Rentara --- Platform Marketplace Penyewaan Perlengkapan Antar
Mahasiswa Berbasis Web

Versi dokumen: 1.0 \| Status: Draft kerja untuk ditinjau dan disepakati

Catatan: keputusan yang belum ditetapkan ditandai sebagai TBD (To Be
Decided).

## 1. Tujuan dan Prinsip Arsitektur

Rentara menggunakan arsitektur modular monolith. Aplikasi web, route
handlers, service layer, dan akses database berada dalam satu codebase
Next.js. Pendekatan ini mengurangi kompleksitas deployment MVP sambil
menjaga batas modul agar dapat dikembangkan.

-   Business logic tidak ditempatkan hanya di browser.

-   Semua otorisasi dan validasi kritis dilakukan di server.

-   Database menjadi sumber kebenaran untuk status dan integritas
    transaksi.

-   Modul berkomunikasi melalui service layer, bukan saling mengubah
    data tanpa aturan.

-   Integrasi eksternal dibungkus adapter agar dapat diganti.

## 2. Technology Stack

| Lapisan \| Teknologi / keputusan \|

| --- \| --- \|

| Frontend \| Next.js App Router, React, TypeScript, Tailwind CSS
  (rencana) \|

| Backend \| Next.js Route Handlers / Server Actions dengan service
  layer \|

| Database \| PostgreSQL \|

| ORM \| Prisma \|

| Authentication \| Auth.js; strategi dan provider dikonfirmasi saat
  implementasi \|

| Validation \| Zod \|

| File storage \| Object storage privat (provider TBD) \|

| Email \| Email provider (TBD) \|

| Testing \| Unit, integration, API, dan end-to-end tests \|

| Version control \| Git dan GitHub \|

## 3. Logical Architecture

Alur request: Browser → Next.js UI → Route Handler/Server Action →
Authentication & Authorization → Input Validation → Domain Service →
Repository/Prisma → PostgreSQL. Domain service dapat memanggil adapter
storage, email, atau payment simulator.

| Komponen \| Tanggung jawab \|

| --- \| --- \|

| Presentation \| Halaman, komponen UI, state tampilan, form. \|

| Route/API layer \| HTTP contract, parsing request, response, status
  code. \|

| Auth & policy \| Identitas pengguna, status akun, role, ownership. \|

| Validation \| Validasi bentuk dan batas input. \|

| Service layer \| Aturan bisnis dan transisi status. \|

| Repository / Prisma \| Query dan persistensi data. \|

| Adapters \| Storage, email, payment simulator. \|

| Database \| Relasi, constraint, transaksi, indeks, audit. \|

## 4. Modul Aplikasi

| Modul \| Tanggung jawab \|

| --- \| --- \|

| auth \| Registrasi, login, sesi, logout. \|

| users \| Profil, universitas, status akun. \|

| verification \| Pengajuan dan review dokumen mahasiswa. \|

| products \| Listing, kategori, gambar, ketersediaan. \|

| bookings \| Pembuatan booking, persetujuan, pembatalan, expiry. \|

| payments \| Simulasi pembayaran, event, refund simulation. \|

| deposits \| Pencatatan deposit dan simulasi pengurangan/pelepasan. \|

| rentals \| Serah terima dan pemeriksaan pengembalian. \|

| disputes \| Pembukaan, peninjauan, resolusi sengketa. \|

| reviews \| Ulasan transaksi selesai. \|

| notifications \| Notifikasi in-app dan email jika tersedia. \|

| admin \| Moderasi, verifikasi, audit, dashboard. \|

## 5. Peran dan Otorisasi

-   USER: dapat mengelola profil, menyewa, dan memasang barang.

-   ADMIN: dapat melakukan fungsi administrasi sesuai policy.

-   Akun USER dapat menjadi renter dan owner pada transaksi berbeda.

-   Role dari browser tidak pernah dipercaya; server mengambil identitas
    dari sesi tervalidasi.

-   Setiap akses booking memeriksa apakah pengguna adalah renter, owner,
    atau admin.

## 6. Siklus Booking

| Transisi \| Pemicu dan syarat \|

| --- \| --- \|

| PENDING_OWNER → AWAITING_PAYMENT \| Pemilik menyetujui; sistem
  menetapkan tenggat pembayaran. \|

| PENDING_OWNER → REJECTED \| Pemilik menolak; slot tidak lagi terkunci.
  \|

| AWAITING_PAYMENT → CONFIRMED \| Pembayaran simulasi valid tercatat
  paid sebelum tenggat. \|

| AWAITING_PAYMENT → EXPIRED \| Tenggat lewat dan belum dibayar. \|

| CONFIRMED → READY_FOR_HANDOVER \| Waktu dan instruksi serah terima
  disepakati. \|

| READY_FOR_HANDOVER → ON_RENTAL \| Konfirmasi serah terima terpenuhi.
  \|

| ON_RENTAL → RETURN_PENDING \| Masa sewa berakhir atau proses
  pengembalian dimulai. \|

| RETURN_PENDING → COMPLETED \| Pemeriksaan selesai tanpa sengketa. \|

| Status relevan → DISPUTED \| Sengketa dibuka; penyelesaian
  deposit/payout simulasi ditahan. \|

| Status aktif → CANCELLED \| Pembatalan hanya jika aturan tahap
  transaksi mengizinkan. \|

## 7. Anti Double Booking

Pencegahan bentrok dilakukan di dua lapis: pemeriksaan ketersediaan pada
service dan exclusion constraint PostgreSQL. Constraint menggunakan
productId equality dan rentang \[startAt, endAt), sehingga interval yang
bersinggungan ditolak, sementara booking berurutan yang tepat bersambung
diperbolehkan.

Status yang mengunci inventaris: PENDING_OWNER, AWAITING_PAYMENT,
CONFIRMED, READY_FOR_HANDOVER, ON_RENTAL, RETURN_PENDING, DISPUTED.
Status terminal seperti REJECTED, CANCELLED, EXPIRED, COMPLETED tidak
mengunci slot.

Migration starter mengasumsikan kolom timestamp PostgreSQL bertipe
TIMESTAMP(3) dan memakai tsrange. Jika schema diubah menjadi
TIMESTAMPTZ, migration perlu memakai tstzrange.

## 8. Payment Simulator

-   Tidak ada dana nyata yang dipindahkan, ditahan, atau dicairkan.

-   Server menentukan hasil simulasi; client tidak boleh mengirim status
    PAID sebagai bukti.

-   Setiap pembayaran memiliki idempotency key dan event key unik.

-   Payment, Deposit, dan PayoutRecord dipisahkan untuk jejak ledger.

-   Sediakan adapter PaymentProvider agar integrasi gateway nyata kelak
    tidak mengubah domain service secara besar.

## 9. Keamanan dan Privasi

-   Hash password dengan Argon2id atau algoritma password hashing yang
    sesuai.

-   Gunakan HTTPS saat deployment.

-   Validasi input dengan schema dan batas ukuran.

-   Batasi upload berdasarkan MIME, ukuran, dan ekstensi; jangan percaya
    nama file.

-   Simpan dokumen verifikasi dalam bucket privat dan akses melalui
    signed URL berumur pendek.

-   Terapkan rate limiting untuk login, registrasi, dan endpoint
    sensitif.

-   Catat tindakan admin dan perubahan status penting pada AuditLog.

-   Jangan masukkan secret ke repository.

## 10. Observability dan Operasional

-   Log terstruktur untuk error dan event penting tanpa membocorkan data
    pribadi.

-   Health endpoint memeriksa koneksi database.

-   Pantau error rate, latency, kegagalan job, dan status database.

-   Siapkan backup PostgreSQL dan uji prosedur restore.

-   Expiry booking membutuhkan scheduler/cron atau worker terjadwal;
    jangan mengandalkan timer browser.

## 11. Deployment Topology

Target awal: Next.js di platform hosting yang mendukung Node runtime;
PostgreSQL managed atau server terkelola; object storage privat untuk
media; email provider untuk verifikasi/notifikasi. Provider final masih
TBD.

## 12. Risiko Teknis

| Risiko \| Mitigasi \|

| --- \| --- \|

| Booking bersamaan \| Exclusion constraint, transaksi, dan integration
  test concurrency. \|

| Manipulasi harga \| Hitung total dari database di server; simpan
  snapshot. \|

| Akses lintas akun \| Policy ownership pada semua service dan test
  negatif. \|

| Event pembayaran ganda \| Idempotency key dan unique event key. \|

| Dokumen bocor \| Private storage, signed URL, access audit. \|

| Job expiry tidak berjalan \| Scheduler eksternal, retry, dan
  monitoring. \|
