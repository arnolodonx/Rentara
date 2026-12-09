# DECISION REGISTER

Rentara \| Architecture & Product Decisions

Produk: Rentara --- Platform Marketplace Penyewaan Perlengkapan Antar
Mahasiswa Berbasis Web

Versi dokumen: 1.0 \| Status: Draft kerja untuk ditinjau dan disepakati

Catatan: keputusan yang belum ditetapkan ditandai sebagai TBD (To Be
Decided).

## 1. Keputusan yang Sudah Disepakati

| Area \| Keputusan \|

| --- \| --- \|

| Framework \| Next.js \|

| Routing \| App Router \|

| Database \| PostgreSQL \|

| ORM \| Prisma \|

| Authentication \| Auth.js \|

| Scope \| Complete MVP \|

| Payment \| Simulasi; tidak ada dana sungguhan. \|

| Architecture \| Modular monolith. \|

| Account roles \| USER untuk pengguna biasa; ADMIN untuk administrator.
  \|

| User capability \| Satu USER dapat menjadi renter dan owner. \|

## 2. Keputusan Teknis yang Direkomendasikan

| Area \| Rekomendasi \|

| --- \| --- \|

| Language \| TypeScript. \|

| Validation \| Zod. \|

| Password hashing \| Argon2id. \|

| Storage \| Object storage privat. \|

| Time \| Simpan UTC, tampilkan Asia/Jakarta. \|

| Booking conflict \| PostgreSQL GiST exclusion constraint. \|

| Payment integrity \| Idempotency key dan event log. \|

## 3. Keputusan Terbuka

| ID \| Keputusan \| Pemilik keputusan \| Status \|

| --- \| --- \| --- \| --- \|

| D-01 \| Provider storage gambar/dokumen \| Product/Technical owner \|
  TBD \|

| D-02 \| Email provider \| Product/Technical owner \| TBD \|

| D-03 \| Hosting dan database hosting \| Product/Technical owner \| TBD
  \|

| D-04 \| Batas respons pemilik \| Product owner \| TBD \|

| D-05 \| Batas waktu pembayaran \| Product owner \| TBD \|

| D-06 \| Kebijakan pembatalan \| Product owner \| TBD \|

| D-07 \| Biaya layanan \| Product owner \| TBD \|

| D-08 \| Denda keterlambatan \| Product owner \| TBD \|

| D-09 \| Kebijakan deposit \| Product owner \| TBD \|

| D-10 \| Auth.js provider/session setup \| Technical owner \| TBD \|

## 4. Cara Menggunakan Register

Setiap keputusan baru dicatat dengan tanggal, pihak yang menyetujui,
alasan, dampak ke dokumen, dan status. Jika keputusan mengubah
requirement atau schema, perbarui PRD/SRS/SDD/API/Database Design secara
konsisten.
