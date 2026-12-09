# Rentara Documentation Package

Dokumentasi proyek Rentara dalam format Markdown (`.md`) agar mudah dibaca oleh AI coding agent, hemat token, dan praktis dipelihara bersama source code.

## Struktur

- `01_Product/` — PRD dan SRS
- `02_Analysis_Design/` — SDD, desain database, dan UI/UX brief
- `03_Technical/` — API contract dan business rules
- `04_Quality/` — software test plan
- `05_Project/` — implementation plan dan decision register

## Cara penggunaan

1. Letakkan folder ini di root repository atau di dalam folder `docs/`.
2. Minta AI coding agent membaca `README.md` terlebih dahulu.
3. Jadikan PRD, SRS, SDD, Database Design, API Contract, Business Rules, dan Decision Register sebagai acuan implementasi.
4. Jika ada keputusan yang masih `TBD`, jangan menganggapnya sebagai keputusan final. Minta persetujuan sebelum menetapkan kebijakan yang berdampak pada transaksi.

## Catatan

- Isi dokumen dikonversi dari paket dokumentasi Word sebelumnya ke Markdown.
- Konversi mempertahankan teks dan tabel yang tersedia; lakukan review visual/struktur bila ada tabel kompleks.
- Dokumen merupakan baseline perencanaan, bukan bukti bahwa fitur telah diimplementasikan.
- Integrasi pembayaran tetap simulasi internal dan tidak memindahkan uang sungguhan.
