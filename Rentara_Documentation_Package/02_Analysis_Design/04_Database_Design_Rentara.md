# DATABASE DESIGN DOCUMENT

Rentara \| Conceptual & Logical Data Model

Produk: Rentara --- Platform Marketplace Penyewaan Perlengkapan Antar
Mahasiswa Berbasis Web

Versi dokumen: 1.0 \| Status: Draft kerja untuk ditinjau dan disepakati

Catatan: keputusan yang belum ditetapkan ditandai sebagai TBD (To Be
Decided).

## 1. Tujuan

Dokumen ini menjelaskan model data inti Rentara. Detail schema Prisma
dan migration SQL disediakan dalam paket starter project terpisah.
Dokumen ini menjadi acuan review sebelum perubahan struktur database.

## 2. Konvensi

-   Primary key menggunakan identifier string (cuid pada Prisma).

-   Relasi memakai foreign key dan aturan ON DELETE sesuai kebutuhan
    histori.

-   Nominal Rupiah disimpan sebagai integer.

-   Tanggal disimpan sebagai timestamp UTC.

-   File disimpan sebagai storageKey; bukan URL publik permanen.

-   Kolom createdAt dan updatedAt digunakan pada entitas operasional
    utama.

## 3. Entitas Utama

| Entitas \| Atribut penting \| Fungsi \|

| --- \| --- \| --- \|

| University \| id, name, domain \| Institusi pengguna. \|

| User \| id, name, email, passwordHash, role, status, universityId \|
  Akun dan profil. \|

| VerificationDocument \| id, userId, storageKey, documentType, status
  \| Dokumen verifikasi privat. \|

| Category \| id, name, slug \| Kategori listing. \|

| Product \| id, ownerId, categoryId, title, pricePerDay, depositAmount,
  status \| Barang yang disewakan. \|

| ProductImage \| id, productId, storageKey, sortOrder \| Media produk.
  \|

| AvailabilityBlock \| id, productId, startAt, endAt \| Periode produk
  tidak tersedia. \|

| Booking \| id, renterId, ownerId, productId, status, startAt, endAt,
  price snapshots \| Transaksi sewa. \|

| Payment \| id, bookingId, purpose, status, amount, idempotencyKey \|
  Pembayaran simulasi. \|

| PaymentEvent \| id, paymentId, eventType, eventKey, payload \| Jejak
  event pembayaran. \|

| Deposit \| id, bookingId, status, amount, deductedAmount \| Ledger
  deposit simulasi. \|

| Handover \| id, bookingId, status, evidenceKeys \| Serah terima
  barang. \|

| ReturnInspection \| id, bookingId, status, damageFound, evidenceKeys
  \| Pemeriksaan pengembalian. \|

| Dispute \| id, bookingId, openedById, assignedToId, status \| Sengketa
  transaksi. \|

| Review \| id, bookingId, authorId, targetId, rating \| Ulasan setelah
  transaksi. \|

| Notification \| id, userId, type, title, body, readAt \| Notifikasi
  in-app. \|

| AuditLog \| id, actorId, action, entityType, entityId, metadata \|
  Jejak aktivitas penting. \|

| PayoutRecord \| id, bookingId, ownerId, amount, status \| Pencatatan
  payout simulasi. \|

## 4. Relasi

-   University 1---N User.

-   User 1---N Product sebagai owner.

-   Category 1---N Product.

-   Product 1---N ProductImage dan AvailabilityBlock.

-   Product 1---N Booking; Booking terhubung ke renter dan owner.

-   Booking 1---N Payment dan Handover; Booking 1---0..1 Deposit,
    ReturnInspection, Dispute, PayoutRecord.

-   Payment 1---N PaymentEvent.

-   Booking 1---N Review; satu author hanya boleh memberi satu review
    per booking.

-   User 1---N Notification dan AuditLog sebagai actor.

## 5. Integritas dan Constraint

| Aturan \| Implementasi \|

| --- \| --- \|

| Email unik \| Unique index pada User.email. \|

| Slug produk unik \| Unique index pada Product.slug. \|

| Periode booking valid \| CHECK endAt \> startAt. \|

| Nominal nonnegatif \| CHECK pada amount, harga, deposit, dan total. \|

| Rating 1--5 \| CHECK constraint. \|

| Review tidak duplikat \| Unique (bookingId, authorId). \|

| Satu deposit per booking \| Unique Deposit.bookingId. \|

| Satu dispute aktif per booking \| Unique Dispute.bookingId pada model
  awal. \|

| Anti-overlap \| GiST exclusion constraint untuk booking aktif per
  productId. \|

## 6. Indeks

-   Product: ownerId/status, categoryId/status, status/isAvailable.

-   Booking: productId/startAt/endAt, renterId/status, ownerId/status,
    status/createdAt.

-   Payment: bookingId/purpose/status.

-   Notification: userId/readAt/createdAt.

-   AuditLog: entityType/entityId/createdAt dan actorId/createdAt.

## 7. Keputusan Desain yang Perlu Review

-   Apakah satu booking boleh memiliki beberapa kali serah terima? Model
    awal mendukung banyak Handover.

-   Apakah satu booking boleh memiliki beberapa sengketa sepanjang
    lifecycle? Model awal membatasi satu record Dispute per booking.

-   Apakah pemilik dapat mengubah jadwal AvailabilityBlock yang sudah
    memiliki booking? Service harus menolak konflik.

-   Perlu diputuskan apakah nomor mahasiswa wajib unik global atau unik
    per universitas.

-   Tentukan kebijakan retensi dokumen verifikasi dan bukti transaksi.

## 8. Backup dan Migrasi

-   Semua perubahan schema dilakukan melalui migration versioned.

-   Migration production dijalankan melalui deploy pipeline, bukan db
    push.

-   Backup berkala dan uji restore diperlukan sebelum go-live.

-   Extension btree_gist harus tersedia pada PostgreSQL untuk exclusion
    constraint.
