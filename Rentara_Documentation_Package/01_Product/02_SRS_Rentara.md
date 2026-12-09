# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)

Rentara \| Functional & Non-functional Requirements

Produk: Rentara --- Platform Marketplace Penyewaan Perlengkapan Antar
Mahasiswa Berbasis Web

Versi dokumen: 1.0 \| Status: Draft kerja untuk ditinjau dan disepakati

Catatan: keputusan yang belum ditetapkan ditandai sebagai TBD (To Be
Decided).

## 1. Tujuan Dokumen

Dokumen ini merinci kebutuhan sistem Rentara sebagai dasar implementasi,
pengujian, dan validasi. SRS melengkapi PRD dengan requirement yang
dapat ditelusuri dan diuji.

## 2. Asumsi dan Batasan

-   Aplikasi berbasis web responsif.

-   Pengguna normal menggunakan role USER; admin menggunakan ADMIN.

-   Pembayaran, deposit, dan payout merupakan simulasi internal.

-   Integrasi email dan object storage dipilih pada tahap konfigurasi.

-   Seluruh nominal uang disimpan sebagai integer Rupiah.

## 3. Functional Requirements

| ID \| Requirement \| Prioritas \|

| --- \| --- \| --- \|

| FR-001 \| Sistem menyediakan registrasi pengguna dengan nama, email,
  dan kredensial yang valid. \| P1 \|

| FR-002 \| Sistem mengizinkan pengguna login dan logout. \| P1 \|

| FR-003 \| Sistem menyimpan password dalam bentuk hash yang aman. \| P1
  \|

| FR-004 \| Sistem menyediakan pembaruan profil pengguna. \| P1 \|

| FR-005 \| Sistem menyediakan pengajuan verifikasi mahasiswa dan
  statusnya. \| P1 \|

| FR-006 \| Sistem membatasi akses dokumen verifikasi hanya untuk pihak
  berwenang. \| P1 \|

| FR-007 \| Sistem menampilkan daftar kategori dan produk aktif. \| P1
  \|

| FR-008 \| Pengguna dapat mencari produk berdasarkan kata kunci. \| P1
  \|

| FR-009 \| Pengguna dapat memfilter produk berdasarkan kategori dan
  parameter yang disepakati. \| P2 \|

| FR-010 \| Sistem menampilkan detail produk, pemilik, harga, deposit,
  lokasi, dan ketersediaan. \| P1 \|

| FR-011 \| Pemilik dapat membuat listing produk. \| P1 \|

| FR-012 \| Pemilik dapat mengubah listing miliknya. \| P1 \|

| FR-013 \| Pemilik dapat menjeda atau mengarsipkan listing miliknya. \|
  P1 \|

| FR-014 \| Sistem memvalidasi harga dan deposit agar tidak negatif. \|
  P1 \|

| FR-015 \| Sistem menyimpan gambar produk menggunakan storage key. \|
  P1 \|

| FR-016 \| Pemilik dapat mengatur blokir ketersediaan produk. \| P2 \|

| FR-017 \| Penyewa dapat mengajukan booking untuk periode valid. \| P1
  \|

| FR-018 \| Sistem menolak booking produk milik penyewa sendiri. \| P1
  \|

| FR-019 \| Pemilik dapat menyetujui atau menolak permintaan booking. \|
  P1 \|

| FR-020 \| Sistem mencegah booking aktif yang tumpang tindih untuk
  produk yang sama. \| P1 \|

| FR-021 \| Sistem menghitung total berdasarkan snapshot harga dan
  durasi. \| P1 \|

| FR-022 \| Sistem menyimpan snapshot harga dan komponen biaya pada
  booking. \| P1 \|

| FR-023 \| Sistem menetapkan tenggat pembayaran setelah booking
  disetujui. \| P1 \|

| FR-024 \| Sistem mengubah booking menjadi expired jika melewati
  tenggat sesuai proses terjadwal. \| P1 \|

| FR-025 \| Sistem menyediakan simulasi pembayaran dengan status yang
  tercatat. \| P1 \|

| FR-026 \| Sistem mencegah pemrosesan pembayaran duplikat melalui
  idempotency key. \| P1 \|

| FR-027 \| Sistem mencatat event pembayaran untuk audit. \| P1 \|

| FR-028 \| Sistem menyediakan pencatatan deposit secara terpisah dari
  payment. \| P1 \|

| FR-029 \| Sistem mencatat serah terima dengan konfirmasi pihak
  terkait. \| P1 \|

| FR-030 \| Sistem mencatat pemeriksaan pengembalian dan bukti kondisi.
  \| P1 \|

| FR-031 \| Pengguna dapat membuka sengketa atas transaksi yang memenuhi
  syarat. \| P1 \|

| FR-032 \| Admin dapat meninjau dan menyelesaikan sengketa. \| P1 \|

| FR-033 \| Sistem menahan penyelesaian simulasi deposit/payout saat
  sengketa berlangsung. \| P1 \|

| FR-034 \| Pengguna dapat memberi ulasan setelah transaksi selesai. \|
  P2 \|

| FR-035 \| Sistem mencegah ulasan ganda dari penulis yang sama pada
  booking yang sama. \| P1 \|

| FR-036 \| Sistem mengirim notifikasi dalam aplikasi untuk peristiwa
  penting. \| P2 \|

| FR-037 \| Admin dapat meninjau dokumen verifikasi. \| P1 \|

| FR-038 \| Admin dapat memoderasi listing. \| P1 \|

| FR-039 \| Sistem menyimpan audit log untuk tindakan administratif dan
  transaksi penting. \| P1 \|

| FR-040 \| Pengguna hanya dapat melihat transaksi yang melibatkan
  dirinya. \| P1 \|

## 4. Aturan Validasi

-   Email harus unik dan formatnya valid.

-   Tanggal selesai harus lebih besar dari tanggal mulai.

-   Durasi sewa harus dihitung konsisten dengan aturan tanggal yang
    disepakati.

-   Harga, deposit, fee, dan jumlah pembayaran tidak boleh negatif.

-   Rating ulasan berada pada rentang 1--5.

-   Hanya pemilik listing yang dapat mengubah listing tersebut.

-   Setiap request sensitif harus memeriksa autentikasi, status akun,
    dan kepemilikan resource di server.

## 5. Non-functional Requirements

| ID \| Kebutuhan \| Kriteria verifikasi \|

| --- \| --- \| --- \|

| NFR-01 \| Security \| Password tidak disimpan plaintext; akses diuji
  untuk role dan ownership. \|

| NFR-02 \| Performance \| Uji halaman utama dan marketplace pada
  dataset uji; ukur Core Web Vitals. \|

| NFR-03 \| Reliability \| Operasi booking dan pembayaran memakai
  transaksi dan idempotency. \|

| NFR-04 \| Usability \| Alur utama dapat diselesaikan pada desktop dan
  mobile browser. \|

| NFR-05 \| Maintainability \| Kode dipisah dalam modul dan service
  layer; migrasi database terdokumentasi. \|

| NFR-06 \| Privacy \| Dokumen identitas tidak memiliki URL publik
  permanen. \|

| NFR-07 \| Localization \| Bahasa antarmuka Indonesia dan zona tampilan
  Asia/Jakarta. \|

## 6. Traceability Ringkas

| Kelompok kebutuhan \| Dokumen desain terkait \| Area pengujian \|

| --- \| --- \| --- \|

| Akun & verifikasi \| SDD, API Contract, DB Design \| AUTH,
  VERIFICATION \|

| Marketplace & produk \| UI/UX, API Contract, DB Design \| PRODUCT,
  SEARCH \|

| Booking & pembayaran \| SDD, DB Design, Business Rules \| BOOKING,
  PAYMENT \|

| Serah terima & sengketa \| SDD, API Contract, DB Design \| RENTAL,
  DISPUTE \|

| Admin & audit \| SDD, API Contract, DB Design \| ADMIN, SECURITY \|
