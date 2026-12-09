# SOFTWARE TEST PLAN

Rentara \| Quality Assurance

Produk: Rentara --- Platform Marketplace Penyewaan Perlengkapan Antar
Mahasiswa Berbasis Web

Versi dokumen: 1.0 \| Status: Draft kerja untuk ditinjau dan disepakati

Catatan: keputusan yang belum ditetapkan ditandai sebagai TBD (To Be
Decided).

## 1. Tujuan

Test plan mendefinisikan pendekatan pengujian untuk memastikan fungsi,
keamanan, dan integritas transaksi Rentara sebelum rilis.

## 2. Jenis Pengujian

| Jenis \| Fokus \|

| --- \| --- \|

| Unit testing \| Fungsi kalkulasi, validasi, aturan transisi status. \|

| Integration testing \| Service dengan PostgreSQL/Prisma, transaksi,
  constraint. \|

| API testing \| Request/response, status code, validasi, otorisasi. \|

| End-to-end \| Alur renter, owner, admin dari awal sampai selesai. \|

| Security testing \| Ownership, role escalation, upload, session, rate
  limit. \|

| Performance testing \| Pencarian, detail produk, dashboard, query
  database. \|

| Regression testing \| Fitur lama tetap berfungsi setelah perubahan. \|

## 3. Lingkungan Uji

-   Database testing terpisah dari data produksi.

-   Akun uji: renter, owner, admin, user suspended, user unverified.

-   Produk uji dengan harga, deposit, availability, dan beberapa
    periode.

-   Payment simulator hanya digunakan pada lingkungan lokal/staging.

-   Gunakan data sintetis; jangan memakai dokumen identitas nyata untuk
    test.

## 4. Test Cases Prioritas

| ID \| Skenario \| Expected result \| Prioritas \|

| --- \| --- \| --- \| --- \|

| TC-AUTH-01 \| Registrasi email baru \| Akun dibuat dengan status awal
  yang benar. \| P1 \|

| TC-AUTH-02 \| Registrasi email terpakai \| Sistem menolak duplikasi
  email. \| P1 \|

| TC-AUTH-03 \| Login password salah \| Akses ditolak tanpa membocorkan
  detail sensitif. \| P1 \|

| TC-VER-01 \| User mengakses dokumen user lain \| Server menolak akses.
  \| P1 \|

| TC-PROD-01 \| User membuat produk valid \| Produk tersimpan sesuai
  pemilik dan kategori. \| P1 \|

| TC-PROD-02 \| User mengubah produk orang lain \| Server menolak
  perubahan. \| P1 \|

| TC-BOOK-01 \| Booking periode tersedia \| Booking tercatat
  PENDING_OWNER. \| P1 \|

| TC-BOOK-02 \| Booking periode tumpang tindih \| Request kedua ditolak
  dengan conflict. \| P1 \|

| TC-BOOK-03 \| Dua request bersamaan \| Hanya satu booking aktif yang
  berhasil mengunci slot. \| P1 \|

| TC-BOOK-04 \| Booking produk sendiri \| Sistem menolak booking. \| P1
  \|

| TC-BOOK-05 \| Harga produk berubah setelah booking \| Snapshot
  transaksi tidak berubah. \| P1 \|

| TC-PAY-01 \| Pembayaran simulasi berhasil \| Status payment dan
  booking berubah sesuai aturan. \| P1 \|

| TC-PAY-02 \| Event pembayaran dikirim dua kali \| Event duplikat tidak
  menggandakan transaksi. \| P1 \|

| TC-PAY-03 \| Client mengirim status PAID tanpa otorisasi \| Server
  mengabaikan/menolak manipulasi. \| P1 \|

| TC-EXP-01 \| Tenggat pembayaran terlewati \| Booking expired dan slot
  dilepas. \| P1 \|

| TC-RENT-01 \| Serah terima dikonfirmasi \| Status bergerak sesuai
  state machine. \| P1 \|

| TC-RETURN-01 \| Pengembalian tanpa masalah \| Inspeksi selesai dan
  booking dapat completed. \| P1 \|

| TC-DISP-01 \| Sengketa dibuka \| Penyelesaian deposit/payout ditahan.
  \| P1 \|

| TC-ADMIN-01 \| Admin menyelesaikan sengketa \| Resolusi tercatat pada
  audit log. \| P1 \|

| TC-REV-01 \| Review sebelum booking selesai \| Sistem menolak review.
  \| P2 \|

| TC-REV-02 \| Review kedua dari author sama \| Unique rule mencegah
  duplikasi. \| P1 \|

## 5. Kriteria Exit

-   Semua test P1 lulus.

-   Tidak ada bug severity critical/high yang belum dimitigasi.

-   Uji concurrency booking berhasil.

-   Tidak ada akses lintas pengguna pada resource privat.

-   Migration dapat diterapkan pada database kosong dan staging.

-   Backup dan restore database telah diuji sebelum production.

## 6. Defect Severity

| Severity \| Definisi \| Contoh \|

| --- \| --- \| --- \|

| Critical \| Kebocoran data, transaksi salah, sistem tidak dapat
  digunakan. \| User dapat mengubah booking milik user lain. \|

| High \| Fungsi utama gagal tanpa workaround layak. \| Semua booking
  gagal dibuat. \|

| Medium \| Fitur terganggu tetapi ada workaround. \| Filter kategori
  tidak bekerja. \|

| Low \| Masalah minor tampilan/copy. \| Spasi atau label tidak
  konsisten. \|

## 7. Template Laporan Bug

| Field \| Isi \|

| --- \| --- \|

| Bug ID \| Nomor unik. \|

| Title \| Ringkasan singkat. \|

| Environment \| Local/staging, browser, versi. \|

| Precondition \| Kondisi awal. \|

| Steps to reproduce \| Langkah reproduksi. \|

| Expected result \| Hasil yang diharapkan. \|

| Actual result \| Hasil aktual. \|

| Severity/Priority \| Dampak dan urgensi. \|

| Evidence \| Screenshot/log tanpa data rahasia. \|

| Status/Assignee \| Open, in progress, fixed, retest, closed. \|
