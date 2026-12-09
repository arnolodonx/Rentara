# PROJECT IMPLEMENTATION PLAN

Rentara \| Delivery Roadmap

Produk: Rentara --- Platform Marketplace Penyewaan Perlengkapan Antar
Mahasiswa Berbasis Web

Versi dokumen: 1.0 \| Status: Draft kerja untuk ditinjau dan disepakati

Catatan: keputusan yang belum ditetapkan ditandai sebagai TBD (To Be
Decided).

## 1. Pendekatan

Pengembangan dilakukan bertahap dengan prioritas pada alur inti dan
integritas transaksi. Setiap tahap menghasilkan fitur yang dapat diuji
sebelum melanjutkan ke tahap berikutnya.

## 2. Tahapan

| Tahap \| Aktivitas \| Output / Definition of Done \|

| --- \| --- \| --- \|

| 0. Discovery & design \| Finalisasi PRD, SRS, SDD, ERD, business
  rules, UI/UX. \| Dokumen disetujui; TBD penting diputuskan. \|

| 1. Foundation \| Setup repo, Next.js, env, PostgreSQL, Prisma,
  migration, lint/typecheck. \| App berjalan lokal; database terkoneksi;
  migration deploy. \|

| 2. Authentication \| Auth.js, registrasi/login, profile, role,
  verification. \| Sesi aman; server-side access control teruji. \|

| 3. Marketplace \| Category, product CRUD, images, search, filter. \|
  User dapat mengelola dan menemukan listing. \|

| 4. Booking \| Availability, booking service, approval, expiry,
  conflict handling. \| Booking flow bekerja dan anti-overlap teruji. \|

| 5. Payment simulation \| Payment ledger, idempotency, deposit, payout
  simulation. \| Tidak ada real-money claim; event tercatat. \|

| 6. Rental lifecycle \| Handover, return inspection, dispute. \| Siklus
  sewa dan sengketa tercatat. \|

| 7. Admin & trust \| Moderation, notifications, reviews, audit
  dashboard. \| Admin dapat mengelola proses operasional. \|

| 8. QA & release \| Regression, security, performance, backup,
  deployment. \| P1 lulus; tidak ada critical/high blocker. \|

## 3. Prioritas MVP

-   P1: Auth, verification, product CRUD, marketplace, booking,
    anti-double-booking, payment simulator, handover/return, admin
    access control.

-   P2: Review, notifikasi lanjutan, filter lanjutan, dashboard
    analytics.

-   P3: Optimasi rekomendasi, integrasi eksternal, fitur pertumbuhan
    pasca-MVP.

## 4. Definition of Done per Fitur

-   Requirement dan acceptance criteria jelas.

-   UI memiliki loading, empty, error, dan success states.

-   Validasi client dan server tersedia; server menjadi otoritas.

-   Policy autentikasi, role, dan ownership diterapkan.

-   Unit/integration/API test relevan lulus.

-   Audit log ditambahkan untuk tindakan sensitif.

-   Dokumentasi endpoint dan perubahan schema diperbarui.

## 5. Git Workflow

-   Branch main selalu dalam kondisi stabil.

-   Gunakan feature branch per modul atau pekerjaan.

-   Pull request mencantumkan ringkasan, screenshot bila UI, migration,
    dan test.

-   Jangan commit .env, secret, file identitas, atau dump database
    sensitif.

-   Review perubahan schema dan aturan status sebelum merge.

## 6. Risiko dan Mitigasi

| Risiko \| Mitigasi \|

| --- \| --- \|

| Scope melebar \| Kunci MVP; fitur non-MVP masuk backlog. \|

| Aturan transaksi belum final \| Tentukan policy sebelum
  booking/payment production. \|

| Integrasi storage/email tertunda \| Gunakan adapter dan mock pada
  development. \|

| Bentrok booking \| Database exclusion constraint dan uji simultan. \|

| Keamanan data mahasiswa \| Minimalkan data, private storage, akses
  berbasis kebutuhan. \|

| Ketergantungan satu developer \| Dokumentasi, code review, issue
  tracker, dan README. \|

## 7. Artefak Proyek

-   PRD, SRS, SDD, Database Design, API Contract, UI/UX Brief.

-   Business Rules, Test Plan, Implementation Plan.

-   Source code, migrations, seed data, environment template.

-   Issue tracker, changelog, test report, release notes.
