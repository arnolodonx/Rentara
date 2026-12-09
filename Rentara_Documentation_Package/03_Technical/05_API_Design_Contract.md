# API DESIGN & CONTRACT

Rentara \| Initial REST API Specification

Produk: Rentara --- Platform Marketplace Penyewaan Perlengkapan Antar
Mahasiswa Berbasis Web

Versi dokumen: 1.0 \| Status: Draft kerja untuk ditinjau dan disepakati

Catatan: keputusan yang belum ditetapkan ditandai sebagai TBD (To Be
Decided).

## 1. Konvensi API

-   Base path: /api/v1 (disarankan untuk API yang akan distabilkan).

-   Format request/response JSON kecuali upload file.

-   Semua endpoint privat membutuhkan sesi valid.

-   Response error menggunakan struktur konsisten: { error: { code,
    message, details? } }.

-   Pagination menggunakan page dan limit atau cursor; tetapkan satu
    konvensi saat implementasi.

-   Nominal uang dalam integer Rupiah. Timestamp ISO 8601 UTC.

## 2. Endpoint Publik

| Method \| Endpoint \| Keterangan \|

| --- \| --- \| --- \|

| GET \| /products \| Daftar produk aktif; search, category, sort,
  pagination. \|

| GET \| /products/:productId \| Detail produk dan ringkasan
  ketersediaan. \|

| GET \| /categories \| Daftar kategori. \|

| GET \| /health \| Status aplikasi dan koneksi database. \|

## 3. Endpoint Akun dan Verifikasi

| Method \| Endpoint \| Akses \|

| --- \| --- \| --- \|

| POST \| /auth/register \| Publik \|

| POST \| /auth/login \| Publik / Auth.js handler \|

| GET \| /me \| USER \|

| PATCH \| /me \| USER \|

| POST \| /me/verification-documents \| USER \|

| GET \| /me/verification-status \| USER \|

| GET \| /admin/verifications \| ADMIN \|

| PATCH \| /admin/verifications/:id \| ADMIN \|

## 4. Endpoint Produk

| Method \| Endpoint \| Akses \|

| --- \| --- \| --- \|

| POST \| /products \| USER aktif \|

| PATCH \| /products/:id \| Owner produk \|

| DELETE \| /products/:id \| Owner produk; soft archive disarankan \|

| POST \| /products/:id/images \| Owner produk \|

| DELETE \| /products/:id/images/:imageId \| Owner produk \|

| POST \| /products/:id/availability-blocks \| Owner produk \|

| DELETE \| /products/:id/availability-blocks/:blockId \| Owner produk
  \|

## 5. Endpoint Booking dan Rental

| Method \| Endpoint \| Akses \|

| --- \| --- \| --- \|

| POST \| /bookings \| USER aktif sebagai renter \|

| GET \| /bookings \| Pihak yang terlibat \|

| GET \| /bookings/:id \| Renter, owner, atau admin \|

| POST \| /bookings/:id/approve \| Owner \|

| POST \| /bookings/:id/reject \| Owner \|

| POST \| /bookings/:id/cancel \| Pihak terkait sesuai aturan \|

| POST \| /bookings/:id/handover \| Renter/owner \|

| POST \| /bookings/:id/return-inspection \| Owner; renter dapat
  mengonfirmasi/menanggapi \|

| POST \| /bookings/:id/disputes \| Pihak terkait \|

| PATCH \| /admin/disputes/:id \| ADMIN \|

## 6. Endpoint Pembayaran Simulasi

| Method \| Endpoint \| Keterangan \|

| --- \| --- \| --- \|

| POST \| /bookings/:id/payments \| Buat simulasi payment; wajib
  idempotency key. \|

| GET \| /payments/:id \| Status payment bagi pihak terkait. \|

| POST \| /payments/:id/simulate-result \| Hanya environment
  demo/admin-controlled; jangan diekspos sebagai endpoint publik
  production. \|

| POST \| /admin/payments/:id/refund-simulation \| ADMIN; pencatatan
  refund simulasi. \|

## 7. Contoh Payload

### 7.1 Create booking

Request: { "productId": "prd_123", "startAt":
"2026-12-01T02:00:00.000Z", "endAt": "2026-12-03T02:00:00.000Z",
"renterNote": "Digunakan untuk kegiatan kampus" }

Response sukses: { "data": { "id": "bkg_123", "status": "PENDING_OWNER",
"rentalDays": 2, "grandTotal": 150000 } }

### 7.2 Error bentrok jadwal

HTTP 409: { "error": { "code": "BOOKING_CONFLICT", "message": "Produk
tidak tersedia pada periode yang dipilih." } }

## 8. HTTP Status

| Status \| Makna \|

| --- \| --- \|

| 200 \| Request berhasil. \|

| 201 \| Resource berhasil dibuat. \|

| 400 \| Format atau validasi input salah. \|

| 401 \| Belum terautentikasi. \|

| 403 \| Tidak memiliki izin. \|

| 404 \| Resource tidak ditemukan. \|

| 409 \| Konflik status atau jadwal. \|

| 422 \| Aturan bisnis tidak terpenuhi. \|

| 429 \| Rate limit terlampaui. \|

| 500 \| Kesalahan server. \|

## 9. Security Contract

-   Jangan menerima userId/role dari payload untuk menentukan identitas
    aktor.

-   Hitung ulang harga dan biaya di server dari data database.

-   Pastikan pengguna adalah renter/owner pada booking yang diakses.

-   Gunakan idempotency key untuk membuat payment dan event callback.

-   Jangan mengembalikan storageKey sensitif atau URL dokumen permanen
    ke pengguna yang tidak berwenang.

-   Audit tindakan admin dan transisi status penting.

## 10. Catatan

Endpoint di atas adalah rancangan kontrak awal, bukan klaim bahwa
seluruh endpoint sudah tersedia pada starter ZIP. Nama, versi, skema
validasi, pagination, dan format response perlu dikunci sebelum
implementasi masing-masing modul.
