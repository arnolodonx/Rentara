# BUSINESS RULES & TRANSACTION POLICY

Rentara \| Operational Rules --- Draft

Produk: Rentara --- Platform Marketplace Penyewaan Perlengkapan Antar
Mahasiswa Berbasis Web

Versi dokumen: 1.0 \| Status: Draft kerja untuk ditinjau dan disepakati

Catatan: keputusan yang belum ditetapkan ditandai sebagai TBD (To Be
Decided).

## 1. Tujuan

Dokumen ini mengumpulkan aturan operasional yang memengaruhi
implementasi. Angka dan kebijakan yang belum disetujui harus dianggap
usulan, bukan aturan final.

## 2. Akun dan Verifikasi

-   Satu akun normal memiliki role USER dan dapat menjadi penyewa maupun
    pemilik.

-   Fitur tertentu dapat dibatasi sampai akun berstatus
    ACTIVE/terverifikasi.

-   Admin memiliki role ADMIN dan seluruh tindakan sensitif dicatat.

-   Dokumen verifikasi disimpan privat dan hanya dapat ditinjau petugas
    berwenang.

## 3. Listing Produk

-   Produk harus memiliki judul, kategori, deskripsi, kondisi, harga per
    hari, lokasi, dan minimal foto sesuai kebijakan final.

-   Harga dan deposit harus bernilai nol atau lebih; apakah deposit nol
    diperbolehkan untuk semua kategori perlu dikonfirmasi.

-   Pemilik hanya dapat mengubah listing miliknya.

-   Listing yang sedang memiliki booking aktif tidak boleh dihapus
    permanen; gunakan pause/archive.

## 4. Booking

-   Booking menyimpan snapshot harga dan biaya.

-   Periode menggunakan interval \[mulai, selesai).

-   Produk tidak boleh memiliki dua booking aktif yang tumpang tindih.

-   Pemilik tidak boleh menyetujui booking jika produk tidak lagi
    tersedia atau ada konflik.

-   Pembatalan setelah pembayaran/serah terima mengikuti kebijakan
    pembatalan final.

## 5. Payment dan Deposit

MVP menggunakan simulasi ledger. Tidak ada dana sungguhan yang diterima,
ditahan, dipindahkan, atau dibayarkan. Istilah escrow tidak boleh
digunakan untuk menjelaskan simulasi ini.

-   Status payment harus diperbarui oleh server-side simulator.

-   Payment event dan idempotency key harus unik.

-   Deposit dicatat terpisah dari payment rental.

-   Pengurangan deposit memerlukan alasan, bukti, nilai, dan audit log.

-   Jika sengketa terbuka, resolusi deposit dan payout simulasi ditahan
    sampai admin memutuskan.

## 6. Handover, Return, dan Dispute

-   Serah terima mencatat waktu, lokasi, konfirmasi pihak, catatan, dan
    bukti bila diperlukan.

-   Pengembalian mencatat kondisi barang dan bukti.

-   Jika ditemukan kerusakan atau pihak tidak sepakat, transaksi dapat
    masuk status DISPUTED.

-   Admin mencatat alasan dan hasil penyelesaian.

-   Sediakan mekanisme eskalasi jika salah satu pihak tidak merespons.

## 7. Parameter Kebijakan yang Perlu Disetujui

| Parameter \| Usulan awal \| Keputusan \|

| --- \| --- \| --- \|

| Batas respons owner \| 12 jam \| TBD \|

| Batas pembayaran \| 1 jam setelah persetujuan \| TBD \|

| Batas inspeksi pengembalian \| 24 jam \| TBD \|

| Biaya layanan \| Belum ditentukan \| TBD \|

| Denda keterlambatan \| Belum ditentukan \| TBD \|

| Deposit minimum/maksimum \| Belum ditentukan \| TBD \|

| Pembatalan renter \| Berdasarkan tahap transaksi \| TBD \|

| Pembatalan owner \| Perlu aturan konsekuensi \| TBD \|

| Masa retensi bukti \| Tentukan sesuai kebijakan privasi \| TBD \|

## 8. Matriks Tanggung Jawab

| Aktivitas \| Renter \| Owner \| Admin \|

| --- \| --- \| --- \| --- \|

| Mengajukan booking \| Responsible \| Informed \| --- \|

| Menyetujui booking \| Informed \| Responsible \| --- \|

| Membayar simulasi \| Responsible \| Informed \| --- \|

| Serah terima \| Responsible \| Responsible \| --- \|

| Pemeriksaan kembali \| Informed \| Responsible \| --- \|

| Membuka sengketa \| Responsible \| Responsible \| Informed \|

| Memutus sengketa \| Informed \| Informed \| Responsible \|

| Moderasi listing \| --- \| Informed \| Responsible \|
