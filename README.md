# Rentara — Platform Penyewaan Perlengkapan Antar Mahasiswa

Rentara adalah marketplace peer-to-peer berbasis web yang menghubungkan mahasiswa yang membutuhkan perlengkapan sementara dengan mahasiswa yang memiliki perlengkapan dan ingin menyewakannya.

## Tech Stack

| Layer | Teknologi |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript (strict) |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | Auth.js v5 (next-auth@beta) |
| Styling | Tailwind CSS |
| Validation | Zod |
| Architecture | Modular Monolith |

## Fitur Utama

- **Autentikasi** — Register (kampus & NIM), login, session management berbasis JWT, verifikasi KTM mahasiswa
- **Marketplace** — Browse produk, search, filter kategori/kondisi/harga/lokasi, sort, pagination, galeri interaktif
- **Manajemen Produk** — Buat, edit, jeda (pause), arsipkan produk, upload foto, blokir tanggal ketersediaan
- **Booking** — Buat booking, persetujuan pemilik, pembatalan, auto-expire, linimasa status, anti-double-booking
- **Pembayaran Simulasi** — Sistem pembayaran simulasi (sukses/gagal, riwayat event, idempotency, refund pembatalan — tidak ada uang nyata)
- **Deposit** — Manajemen deposit simulasi terpisah (tahan, lepas, potong dengan audit log & penahanan saat sengketa)
- **Siklus Sewa** — Serah terima + bukti foto, pengembalian + bukti foto, inspeksi kerusakan
- **Sengketa** — Pengajuan dan penyelesaian sengketa oleh admin
- **Ulasan** — Rating dan komentar setelah sewa selesai (satu ulasan per pihak per booking)
- **Notifikasi & Pesan** — Notifikasi in-app real-time dan chat antar mahasiswa + fitur Sekitar Saya & pemilih lokasi peta interaktif (OpenStreetMap + reverse geocoding)
- **Admin Dashboard** — Overview, pengguna, verifikasi KTM, moderasi produk, sengketa, monitoring simulasi pembayaran, audit log

## Prasyarat

- Node.js >= 18
- PostgreSQL >= 14
- npm >= 9

## Setup & Instalasi

### 1. Clone dan install dependencies

```bash
git clone <repo-url>
cd Rentara
npm install
npm install -D tsx
```

### 2. Konfigurasi environment

```bash
cp .env.example .env
```

Edit `.env` dan isi nilai berikut:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/rentara"
AUTH_SECRET="random-secret-min-32-chars"
```

Generate `AUTH_SECRET` yang aman:
```bash
openssl rand -base64 32
```

### 3. Setup database

```bash
# Buat database PostgreSQL terlebih dahulu
createdb rentara

# Generate Prisma client
npm run db:generate

# Jalankan migrasi (buat tabel)
npm run db:migrate
# ATAU untuk development cepat tanpa migrasi:
npm run db:push

# (Opsional) Tambahkan GiST exclusion constraint untuk anti-double-booking
psql rentara < prisma/migrations/gist_exclusion.sql
```

### 4. Seed data

```bash
npm run db:seed
```

Ini akan membuat:
- 3 universitas (UI, ITB, UGM)
- 9 kategori produk
- 1 admin account
- 4 user accounts
- 10 produk contoh

**Akun test:**
| Email | Password | Role |
|---|---|---|
| admin@rentara.ac.id | Admin123! | Admin |
| budi.santoso@ui.ac.id | User1234! | User |
| sari.dewi@itb.ac.id | User1234! | User |
| andi.prasetyo@ugm.ac.id | User1234! | User |

### 5. Jalankan aplikasi

```bash
npm run dev
```

Buka http://localhost:3000

## Perintah Development

```bash
npm run dev          # Development server
npm run build        # Production build
npm run typecheck    # TypeScript check
npm run test         # Jalankan unit tests (node:test via tsx)
npm run check        # Jalankan typecheck + unit tests sekaligus
npm run lint         # ESLint check
npm run db:studio    # Prisma Studio (GUI database)
npm run db:seed      # Seed data
npm run db:reset     # Reset & re-migrate (HATI-HATI: hapus semua data)
```

## Struktur Proyek

```
src/
├── app/
│   ├── (auth)/          # Login, Register pages
│   ├── (main)/          # Landing, Marketplace, Product Detail
│   ├── (dashboard)/     # Dashboard, Profil, Booking, Admin
│   └── api/             # API Routes (REST)
│       ├── auth/        # Auth.js handlers
│       └── v1/          # Aplikasi API v1
├── components/
│   ├── ui/              # Reusable UI components
│   └── layout/          # Navbar, Footer
├── lib/
│   ├── auth.ts          # Auth.js config
│   ├── prisma.ts        # Prisma singleton
│   ├── api-utils.ts     # API response helpers
│   ├── utils.ts         # Formatting, calculation utilities
│   └── validations.ts   # Zod validation schemas
├── services/            # Business logic layer
│   ├── user.service.ts
│   ├── product.service.ts
│   ├── booking.service.ts
│   ├── payment.service.ts
│   ├── notification.service.ts
│   └── audit.service.ts
└── types/
    └── next-auth.d.ts   # Type augmentation
```

## Troubleshooting Login

Jika muncul pesan **"Tidak dapat terhubung ke server database"** atau gagal login setelah restart laptop:

1. Pastikan PostgreSQL sedang berjalan:
   ```powershell
   & "$env:LOCALAPPDATA\Programs\pgsql\start-postgres.cmd"
   ```
2. Verifikasi koneksi database:
   ```powershell
   npm run db:check
   ```
3. Jika database baru dibuat, jalankan `npm run db:push` dan `npm run db:seed`.

## Catatan Penting

- **Sistem Pembayaran**: Ini adalah **simulasi**. Tidak ada uang nyata yang berpindah.
- **Upload File**: File disimpan di `public/uploads/` (lokal). Untuk produksi, gunakan cloud storage.
- **Anti-Double-Booking**: Proteksi overlap dilakukan di service layer. Untuk produksi, tambahkan GiST exclusion constraint PostgreSQL.
- **Email**: Notifikasi hanya in-app. Integrasi email tidak dikonfigurasi.

## Keterbatasan MVP

1. Tidak ada integrasi payment gateway nyata
2. Upload foto disimpan lokal (bukan cloud storage)
3. Tidak ada notifikasi email
4. Rate limiting belum diimplementasi di semua endpoint
5. GiST constraint perlu ditambahkan manual untuk produksi

## Lisensi

Proyek akademik — Mata Kuliah Pemrograman Web.
