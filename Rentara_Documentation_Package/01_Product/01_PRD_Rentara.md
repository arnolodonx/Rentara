# PRODUCT REQUIREMENTS DOCUMENT (PRD)

Rentara \| Product Definition

Produk: Rentara --- Platform Marketplace Penyewaan Perlengkapan Antar
Mahasiswa Berbasis Web

Versi dokumen: 1.0 \| Status: Draft kerja untuk ditinjau dan disepakati

Catatan: keputusan yang belum ditetapkan ditandai sebagai TBD (To Be
Decided).

## 1. Ringkasan Produk

Rentara adalah marketplace berbasis web yang mempertemukan mahasiswa
yang membutuhkan perlengkapan untuk sementara waktu dengan mahasiswa
lain yang memiliki barang untuk disewakan. Platform berfokus pada
lingkungan perguruan tinggi, kemudahan pencarian, transparansi
transaksi, dan pencatatan proses sewa.

## 2. Latar Belakang dan Masalah

-   Mahasiswa terkadang membutuhkan barang tertentu hanya untuk kegiatan
    sementara, seperti kamera, proyektor, perlengkapan acara, atau alat
    akademik.

-   Pemilik barang memiliki peluang memanfaatkan barang yang tidak
    selalu digunakan.

-   Proses penyewaan informal melalui percakapan pribadi menyulitkan
    pencatatan ketersediaan, persetujuan, pembayaran, serah terima, dan
    pengembalian.

-   Rentara menyediakan alur terstruktur agar informasi barang dan
    status transaksi lebih mudah dipantau.

## 3. Visi, Misi, dan Tujuan

Visi: menjadi platform penyewaan perlengkapan antar mahasiswa yang mudah
diakses, transparan, dan dapat dipercaya.

-   Mempertemukan pemilik barang dan penyewa dalam satu marketplace.

-   Membantu pengguna mengelola katalog, jadwal, dan permintaan sewa.

-   Menyediakan jejak transaksi, serah terima, pengembalian, dan
    penanganan sengketa.

-   Membangun kepercayaan melalui verifikasi pengguna, ulasan, dan
    moderasi.

## 4. Target Pengguna dan Aktor

| Aktor \| Deskripsi \| Kapabilitas utama \|

| --- \| --- \| --- \|

| Pengguna (USER) \| Mahasiswa yang telah mendaftar; dapat berperan
  sebagai penyewa maupun pemilik. \| Mencari barang, menyewa, memasang
  barang, mengelola transaksi, memberi ulasan. \|

| Administrator (ADMIN) \| Pengelola platform. \| Verifikasi, moderasi,
  penanganan sengketa, pemantauan, audit. \|

Satu akun USER dapat menyewa sekaligus menyewakan barang. Renter dan
Owner adalah peran kontekstual dalam transaksi, bukan role akun yang
saling eksklusif.

## 5. Ruang Lingkup MVP

### 5.1 Termasuk MVP

-   Registrasi, login, profil, dan status verifikasi mahasiswa.

-   Marketplace, kategori, pencarian, filter, detail produk.

-   CRUD produk dan pengelolaan ketersediaan.

-   Pengajuan booking dan persetujuan pemilik.

-   Simulasi pembayaran dan pencatatan deposit.

-   Konfirmasi serah terima dan pemeriksaan pengembalian.

-   Penanganan sengketa oleh admin.

-   Notifikasi, ulasan, moderasi, audit log, dashboard admin.

### 5.2 Di luar MVP

-   Aplikasi native Android/iOS.

-   Integrasi kurir dan logistik.

-   Rekomendasi berbasis AI dan dynamic pricing.

-   Loyalty point, membership premium.

-   Payment gateway dan transfer dana nyata.

-   Pencairan dana sungguhan kepada pemilik.

## 6. Fitur dan Kebutuhan Tingkat Produk

| ID \| Fitur \| Ringkasan kebutuhan \|

| --- \| --- \| --- \|

| PR-01 \| Akun & verifikasi \| Pengguna mendaftar, masuk, memperbarui
  profil, dan mengajukan verifikasi mahasiswa. \|

| PR-02 \| Marketplace \| Pengguna melihat katalog, mencari, memfilter,
  dan membuka detail produk. \|

| PR-03 \| Manajemen produk \| Pemilik membuat, mengubah, menjeda, dan
  mengarsipkan listing. \|

| PR-04 \| Booking \| Penyewa memilih periode; pemilik
  menyetujui/menolak; sistem mengunci periode yang valid. \|

| PR-05 \| Pembayaran simulasi \| Sistem mencatat status pembayaran
  simulasi tanpa memindahkan uang. \|

| PR-06 \| Rental lifecycle \| Pihak terkait mengonfirmasi serah terima
  dan pengembalian. \|

| PR-07 \| Sengketa \| Pengguna dapat melaporkan masalah; admin meninjau
  bukti dan menetapkan resolusi. \|

| PR-08 \| Kepercayaan \| Ulasan hanya dapat diberikan oleh pihak yang
  terlibat dalam transaksi selesai. \|

| PR-09 \| Administrasi \| Admin mengelola verifikasi, moderasi,
  sengketa, dan audit. \|

## 7. Kategori Produk

-   Elektronik

-   Peralatan Akademik

-   Fotografi dan Video

-   Perlengkapan Organisasi

-   Olahraga

-   Perlengkapan Acara

-   Lainnya

## 8. Status Transaksi

| Objek \| Status \|

| --- \| --- \|

| Booking \| PENDING_OWNER, REJECTED, AWAITING_PAYMENT, CONFIRMED,
  READY_FOR_HANDOVER, ON_RENTAL, RETURN_PENDING, COMPLETED, CANCELLED,
  EXPIRED, DISPUTED \|

| Payment \| UNPAID, PENDING, PAID, FAILED, EXPIRED, REFUND_PENDING,
  PARTIALLY_REFUNDED, REFUNDED \|

| Deposit \| NOT_REQUIRED, PENDING, HELD, RELEASE_PENDING,
  PARTIALLY_DEDUCTED, RELEASED, DISPUTED \|

## 9. Aturan Bisnis Inti

-   Pengguna tidak boleh menyewa barang miliknya sendiri.

-   Booking hanya dapat dibuat untuk produk aktif dan tersedia.

-   Periode booking harus valid; tanggal selesai lebih besar dari
    tanggal mulai.

-   Booking aktif untuk produk yang sama tidak boleh saling tumpang
    tindih.

-   Harga, deposit, biaya layanan, dan total disimpan sebagai snapshot
    pada booking.

-   Pembayaran dan deposit MVP hanya simulasi ledger; bukan escrow dan
    tidak melibatkan uang sungguhan.

-   Pengurangan deposit harus memiliki alasan, bukti, dan catatan audit.

-   Ulasan hanya untuk transaksi selesai dan satu ulasan per penulis per
    booking.

## 10. Kebutuhan Nonfungsional

| Area \| Target awal \|

| --- \| --- \|

| Keamanan \| Otorisasi di server, hash password, validasi input,
  pembatasan akses dokumen privat. \|

| Kinerja \| Target Core Web Vitals: LCP ≤2,5 detik; INP ≤200 ms; CLS
  ≤0,1 pada halaman utama. \|

| Ketersediaan \| Target operasional awal 99,5% setelah monitoring dan
  deployment stabil. \|

| Integritas \| Constraint database, transaksi atomik, idempotency untuk
  operasi pembayaran. \|

| Waktu \| Timestamp disimpan UTC dan ditampilkan dalam zona
  Asia/Jakarta. \|

| Privasi \| Dokumen verifikasi disimpan privat; minimisasi data dan
  pembatasan retensi. \|

## 11. Metrik Keberhasilan

-   Jumlah pengguna terdaftar dan terverifikasi.

-   Jumlah listing aktif.

-   Jumlah booking dibuat dan diselesaikan.

-   Rasio booking selesai terhadap booking disetujui.

-   Jumlah sengketa dan waktu penyelesaiannya.

-   Tingkat keberhasilan pencarian hingga booking.

## 12. Keputusan Terbuka (TBD)

| Keputusan \| Status / tindak lanjut \|

| --- \| --- \|

| Batas respons pemilik \| TBD; rekomendasi awal 12 jam, perlu
  persetujuan. \|

| Batas pembayaran \| TBD; rekomendasi awal 1 jam setelah persetujuan.
  \|

| Kebijakan pembatalan \| TBD; tentukan berdasarkan tahap transaksi. \|

| Biaya layanan \| TBD; tentukan apakah nominal tetap atau persentase.
  \|

| Denda keterlambatan \| TBD; tentukan metode hitung dan batas maksimum.
  \|

| Kebijakan deposit \| TBD; tentukan kapan wajib, bukti potongan, dan
  proses pelepasan. \|

| Storage gambar/dokumen \| TBD; pilih object storage dengan bucket
  privat. \|

| Email provider \| TBD. \|

| Hosting \| TBD. \|

## 13. Kriteria Penerimaan Produk

-   Pengguna dapat membuat akun dan mengakses fitur sesuai status akun.

-   Listing dapat dibuat dan ditampilkan setelah memenuhi aturan
    moderasi.

-   Sistem menolak booking pada periode yang bentrok.

-   Perubahan harga produk tidak mengubah snapshot transaksi lama.

-   Status booking dan pembayaran hanya berubah melalui proses server
    yang tervalidasi.

-   Admin dapat meninjau verifikasi dan sengketa dengan jejak audit.
