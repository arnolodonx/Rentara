# UI/UX DESIGN BRIEF

Rentara \| User Experience & Interface Specification

Produk: Rentara --- Platform Marketplace Penyewaan Perlengkapan Antar
Mahasiswa Berbasis Web

Versi dokumen: 1.0 \| Status: Draft kerja untuk ditinjau dan disepakati

Catatan: keputusan yang belum ditetapkan ditandai sebagai TBD (To Be
Decided).

## 1. Tujuan

Dokumen ini menjadi brief desain Figma dan dasar penyusunan wireframe,
prototype, serta komponen antarmuka Rentara.

## 2. Prinsip Desain

-   Mudah dipahami oleh mahasiswa dan pengguna baru.

-   Fokus pada informasi penting: harga, periode, deposit, kondisi,
    lokasi, dan status.

-   Status transaksi harus konsisten dan mudah dibedakan.

-   Mobile responsive; alur utama nyaman di layar ponsel.

-   Aksesibilitas: kontras memadai, label form jelas, fokus keyboard
    terlihat.

-   Hindari menyembunyikan biaya atau ketentuan penting.

## 3. Sitemap

| Area \| Halaman \|

| --- \| --- \|

| Public \| Landing, Marketplace, Product Detail, Category/Search. \|

| Auth \| Register, Login, Forgot Password (jika diputuskan),
  Verification. \|

| User \| Dashboard, Profile, My Listings, Add/Edit Product, Booking
  Requests, My Rentals, Transaction Detail, Notifications. \|

| Admin \| Admin Overview, User Verification, Product Moderation,
  Disputes, Audit Logs. \|

## 4. User Flows Prioritas

### 4.1 Penyewa

1.  Buka marketplace dan cari produk.

2.  Buka detail, periksa harga, deposit, kondisi, lokasi, dan kalender.

3.  Pilih periode sewa dan ajukan booking.

4.  Menunggu persetujuan pemilik.

5.  Jika disetujui, lanjutkan simulasi pembayaran sebelum tenggat.

6.  Koordinasi dan konfirmasi serah terima.

7.  Gunakan barang, lalu lakukan proses pengembalian.

8.  Konfirmasi penyelesaian dan berikan ulasan.

### 4.2 Pemilik

1.  Membuat listing dan mengunggah foto.

2.  Mengisi deskripsi, kondisi, harga, deposit, lokasi, dan
    ketersediaan.

3.  Menerima permintaan booking.

4.  Memeriksa periode dan menyetujui atau menolak.

5.  Mengonfirmasi serah terima dan pengembalian.

6.  Menanggapi sengketa jika terjadi.

### 4.3 Admin

1.  Melihat antrean verifikasi dan listing yang perlu ditinjau.

2.  Membuka detail dan bukti yang relevan.

3.  Menyetujui/menolak dengan alasan.

4.  Meninjau sengketa dan bukti.

5.  Mencatat resolusi dan memastikan audit trail tersimpan.

## 5. Daftar Layar Minimum

| Layar \| Elemen wajib \|

| --- \| --- \|

| Landing \| Value proposition, CTA daftar/login, kategori populer,
  produk unggulan. \|

| Marketplace \| Search, filter, sort, product card, pagination/empty
  state. \|

| Product detail \| Galeri, deskripsi, kondisi, pemilik, harga, deposit,
  availability calendar, CTA booking. \|

| Register/Login \| Input tervalidasi, error state, password visibility,
  loading state. \|

| Dashboard \| Ringkasan transaksi, listing, notifikasi, status
  verifikasi. \|

| Product form \| Foto, kategori, deskripsi, kondisi, harga, deposit,
  lokasi, validasi. \|

| Booking detail \| Ringkasan biaya, jadwal, status timeline, aksi
  sesuai status. \|

| Admin \| Sidebar, tabel, filter status, detail review, confirmation
  dialog. \|

## 6. Komponen Design System

-   Color tokens: primary, secondary, surface, text, success, warning,
    danger, border.

-   Typography scale: display, heading, body, caption, label.

-   Buttons: primary, secondary, destructive, ghost; disabled/loading
    states.

-   Form controls: input, textarea, select, date picker, upload.

-   Cards: product, transaction, notification, statistic.

-   Status badge: pending, approved, rejected, paid, disputed,
    completed.

-   Modal/dialog, toast, tabs, pagination, skeleton, empty state.

## 7. Status dan Microcopy

| Status \| Gaya penyajian \| Contoh teks \|

| --- \| --- \| --- \|

| PENDING_OWNER \| Netral / amber \| Menunggu persetujuan pemilik \|

| AWAITING_PAYMENT \| Amber \| Menunggu pembayaran simulasi \|

| CONFIRMED \| Biru / success \| Booking dikonfirmasi \|

| ON_RENTAL \| Biru \| Sedang disewa \|

| RETURN_PENDING \| Amber \| Menunggu pemeriksaan pengembalian \|

| DISPUTED \| Merah \| Sedang ditinjau admin \|

| COMPLETED \| Hijau \| Transaksi selesai \|

## 8. Empty, Error, dan Loading States

-   Marketplace kosong: tampilkan pesan dan ajakan mengubah filter.

-   Form gagal: jelaskan field yang perlu diperbaiki.

-   Jadwal bentrok: tampilkan alasan dan minta pilih periode lain.

-   Upload gagal: tampilkan format/ukuran yang diterima dan tombol coba
    lagi.

-   Loading data: gunakan skeleton; hindari layout bergeser.

-   Aksi destruktif: tampilkan konfirmasi dan dampaknya.

## 9. Deliverables Figma

-   Low-fidelity wireframe seluruh layar prioritas.

-   High-fidelity desktop dan mobile untuk alur utama.

-   Clickable prototype renter, owner, dan admin.

-   Design tokens dan komponen reusable.

-   Handoff notes: spacing, typography, states, responsive behavior,
    assets.

## 10. Hal yang Belum Diputuskan

-   Brand identity, logo, warna final, dan tipografi.

-   Apakah landing page menampilkan listing tanpa login.

-   Detail filter marketplace dan aturan lokasi.

-   Apakah kalender memakai rentang tanggal atau pilihan hari.

-   Kebijakan akses dan tampilan status verifikasi.
