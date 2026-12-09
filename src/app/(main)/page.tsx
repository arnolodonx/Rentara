import Link from "next/link";
import { Search, Shield, Calendar, Star, ArrowRight, Package } from "lucide-react";

export default function HomePage() {
  return (
    <>
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-brand-50 to-white">
        <div className="container-page py-16 md:py-24">
          <div className="max-w-2xl mx-auto text-center">
            <h1 className="text-display md:text-[2.75rem] md:leading-tight text-text-primary mb-4">
              Sewa Perlengkapan dari{" "}
              <span className="text-brand-600">Sesama Mahasiswa</span>
            </h1>
            <p className="text-body md:text-lg text-text-secondary mb-8 max-w-xl mx-auto">
              Rentara mempertemukan mahasiswa yang butuh perlengkapan sementara
              dengan pemilik barang di lingkungan kampus. Transparan, terstruktur,
              dan mudah digunakan.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href="/marketplace"
                className="btn-primary btn-lg"
              >
                <Search className="h-5 w-5" />
                Jelajahi Marketplace
              </Link>
              <Link
                href="/register"
                className="btn-secondary btn-lg"
              >
                Daftar Sekarang
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 bg-white">
        <div className="container-page">
          <h2 className="text-h2 text-center mb-12">Cara Kerja Rentara</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              {
                step: "1",
                title: "Cari & Temukan",
                desc: "Telusuri katalog perlengkapan dari mahasiswa lain. Filter berdasarkan kategori, harga, dan lokasi.",
              },
              {
                step: "2",
                title: "Ajukan Sewa",
                desc: "Pilih periode sewa dan ajukan booking. Pemilik akan meninjau dan merespons permintaan Anda.",
              },
              {
                step: "3",
                title: "Serah Terima",
                desc: "Setelah pembayaran simulasi dikonfirmasi, koordinasikan serah terima dan nikmati barangnya.",
              },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-700 font-bold text-lg flex items-center justify-center mx-auto mb-4">
                  {item.step}
                </div>
                <h3 className="text-h4 mb-2">{item.title}</h3>
                <p className="text-body text-text-secondary">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-surface-secondary">
        <div className="container-page">
          <h2 className="text-h2 text-center mb-12">Mengapa Rentara?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: <Shield className="h-6 w-6" />,
                title: "Terverifikasi",
                desc: "Verifikasi mahasiswa untuk keamanan transaksi.",
              },
              {
                icon: <Calendar className="h-6 w-6" />,
                title: "Jadwal Jelas",
                desc: "Kalender ketersediaan dan periode sewa terstruktur.",
              },
              {
                icon: <Star className="h-6 w-6" />,
                title: "Ulasan Jujur",
                desc: "Rating dan review hanya dari transaksi yang selesai.",
              },
              {
                icon: <Package className="h-6 w-6" />,
                title: "Jejak Transaksi",
                desc: "Serah terima, pengembalian, dan sengketa tercatat.",
              },
            ].map((f) => (
              <div key={f.title} className="card p-6">
                <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
                  {f.icon}
                </div>
                <h3 className="text-h4 mb-1">{f.title}</h3>
                <p className="text-caption text-text-secondary">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 bg-white">
        <div className="container-page">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-h2">Kategori Populer</h2>
            <Link href="/marketplace" className="text-sm text-brand-600 font-medium hover:underline">
              Lihat Semua →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[
              { name: "Elektronik", slug: "elektronik" },
              { name: "Fotografi & Video", slug: "fotografi-video" },
              { name: "Peralatan Akademik", slug: "peralatan-akademik" },
              { name: "Perlengkapan Organisasi", slug: "perlengkapan-organisasi" },
              { name: "Olahraga", slug: "olahraga" },
              { name: "Perlengkapan Acara", slug: "perlengkapan-acara" },
            ].map((cat) => (
              <Link
                key={cat.slug}
                href={`/marketplace?category=${cat.slug}`}
                className="card-hover p-4 text-center group"
              >
                <p className="text-sm font-medium text-text-primary group-hover:text-brand-600 transition-colors">
                  {cat.name}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-brand-600">
        <div className="container-page text-center">
          <h2 className="text-h1 text-white mb-4">
            Punya barang menganggur?
          </h2>
          <p className="text-body text-brand-100 mb-8 max-w-lg mx-auto">
            Sewakan perlengkapan Anda ke mahasiswa lain dan dapatkan manfaat
            dari barang yang jarang dipakai.
          </p>
          <Link href="/register" className="inline-flex items-center gap-2 bg-white text-brand-700 font-medium rounded-lg px-6 py-3 hover:bg-brand-50 transition-colors">
            Mulai Sewakan
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </>
  );
}
