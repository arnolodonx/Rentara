export type OnboardingStepId =
  | "welcome"
  | "dashboard"
  | "my-products"
  | "orders-rentals"
  | "complete";

export interface OnboardingStep {
  id: OnboardingStepId;
  badge: string;
  title: string;
  description: string;
  highlights: string[];
  note?: string;
  targetSelectors: string[];
}

export interface OnboardingUserContext {
  role?: string | null;
  status?: string | null;
  name?: string | null;
}

/**
 * Returns the 5-stage Rentara onboarding guide tailored to the authenticated account role and status.
 */
export function getOnboardingSteps(
  context: OnboardingUserContext = {}
): OnboardingStep[] {
  const isAdmin = context.role === "ADMIN";
  const isPending = context.status === "PENDING_VERIFICATION";

  const dashboardHighlights = [
    "Ringkasan jumlah produk listing, total sewaan, dan ulasan tertulis",
    "Pemantauan status verifikasi akun mahasiswa secara langsung",
    "Tombol Aksi Cepat untuk langsung menambah barang atau memantau transaksi",
  ];

  if (isAdmin) {
    dashboardHighlights.push(
      "Khusus akun Admin: menu Administrasi tersedia di sidebar untuk mengelola pengguna, verifikasi KTM, dan moderasi produk"
    );
  } else if (isPending) {
    dashboardHighlights.push(
      "Status akun Anda masih menunggu verifikasi — unggah KTM di menu Profil untuk mengaktifkan fitur sewa penuh"
    );
  }

  return [
    {
      id: "welcome",
      badge: "Tahap 1 · Pengenalan",
      title: "Selamat Datang di Rentara!",
      description:
        "Rentara adalah platform marketplace penyewaan barang antar mahasiswa yang memudahkan Anda menyewakan barang yang jarang dipakai maupun mencari perlengkapan yang Anda butuhkan secara praktis dan aman.",
      highlights: [
        "Sewakan kamera, elektronik, perlengkapan kuliah, hingga alat outdoor ke sesama mahasiswa",
        "Temukan pemilik barang terdekat dan berkomunikasi langsung lewat fitur Pesan",
      ],
      targetSelectors: [],
    },
    {
      id: "dashboard",
      badge: "Tahap 2 · Ringkasan Akun",
      title: "Dashboard Utama Rentara",
      description:
        "Halaman Dashboard berfungsi sebagai pusat kendali untuk melihat statistik aktivitas akun, ringkasan penyewaan, serta navigasi cepat ke seluruh layanan Rentara.",
      highlights: dashboardHighlights,
      targetSelectors: [
        '[data-tour="dashboard-summary"]',
        '[data-tour="nav-dashboard"]',
        '[data-tour="mobile-menu-toggle"]',
      ],
    },
    {
      id: "my-products",
      badge: "Tahap 3 · Pemilik Barang",
      title: "Menambahkan & Mengelola Produk Saya",
      description:
        "Gunakan menu Produk Saya untuk mendaftarkan barang yang ingin Anda sewakan, mengatur harga, dan memantau status ketersediaan barang.",
      highlights: [
        "Nama Barang & Kategori: tuliskan nama yang jelas dan pilih kategori yang sesuai",
        "Deskripsi & Kondisi: jelaskan detail fungsi serta kelengkapan barang Anda",
        "Harga Sewa & Lokasi: tentukan tarif sewa per hari dan lokasi pengambilan barang",
        "Foto Produk: unggah foto yang terang dan jelas agar penyewa lebih percaya",
      ],
      targetSelectors: [
        '[data-tour="nav-my-products"]',
        '[data-tour="quick-add-product"]',
        '[data-tour="mobile-menu-toggle"]',
      ],
    },
    {
      id: "orders-rentals",
      badge: "Tahap 4 · Transaksi Sewa",
      title: "Pesanan Masuk dan Kelola Penyewaan",
      description:
        "Seluruh proses transaksi penyewaan terpusat pada menu Pesanan Masuk (untuk pemilik barang) dan Kelola Sewa (untuk penyewa) agar setiap tahap berjalan transparan.",
      highlights: [
        "Buka Pesanan Masuk untuk meninjau detail permintaan sewa yang masuk",
        "Pilih Terima atau Tolak permintaan sewa sesuai jadwal ketersediaan barang",
        "Pantau status pembayaran, serah terima, masa sewa aktif, hingga pengembalian di Kelola Sewa",
      ],
      targetSelectors: [
        '[data-tour="nav-orders-group"]',
        '[data-tour="quick-orders"]',
        '[data-tour="mobile-menu-toggle"]',
      ],
    },
    {
      id: "complete",
      badge: "Tahap 5 · Siap Digunakan",
      title: "Panduan Selesai!",
      description: isAdmin
        ? "Anda telah mengenal fitur utama Rentara mulai dari Dashboard, pengelolaan Produk Saya, alur Pesanan Masuk & Kelola Sewa, hingga panel Administrasi."
        : "Anda sudah siap menggunakan Rentara! Jelajahi Marketplace untuk menyewa kebutuhan Anda, daftarkan barang di Produk Saya, dan pantau transaksi dari Dashboard.",
      highlights: [
        "Gunakan menu Profil untuk melengkapi data kampus, verifikasi KTM, dan Lokasi Saya",
        "Cek menu Sekitar Saya dan Pesan untuk berkoordinasi dengan sesama pengguna",
      ],
      note: "Anda dapat membuka kembali panduan ini kapan saja melalui menu Profil atau menu akun di Navbar.",
      targetSelectors: [],
    },
  ];
}

export interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface FloatingCardPosition {
  centered: boolean;
  top: number;
  left: number;
  width: number;
}

/**
 * Computes responsive floating dialog placement near a spotlighted element while keeping
 * the card strictly inside the visible viewport bounds.
 */
export function computeTourCardPosition(params: {
  targetRect: RectBox | null;
  viewportWidth: number;
  viewportHeight: number;
  cardWidth?: number;
  estimatedCardHeight?: number;
}): FloatingCardPosition {
  const {
    targetRect,
    viewportWidth,
    viewportHeight,
    cardWidth = 440,
    estimatedCardHeight = 360,
  } = params;

  const padding = 16;
  const clampedWidth = Math.min(cardWidth, Math.max(280, viewportWidth - padding * 2));

  // Center on mobile screens or when no DOM target is highlighted
  if (!targetRect || viewportWidth < 768) {
    return {
      centered: true,
      top: padding,
      left: padding,
      width: clampedWidth,
    };
  }

  const gap = 16;
  const targetRight = targetRect.left + targetRect.width;
  const targetBottom = targetRect.top + targetRect.height;

  let left: number;
  let top: number;

  // Prefer placing to the right of narrow sidebar navigation targets
  if (
    targetRect.left < viewportWidth * 0.35 &&
    targetRight + gap + clampedWidth <= viewportWidth - padding
  ) {
    left = targetRight + gap;
    top = targetRect.top;
  } else if (targetBottom + gap + estimatedCardHeight <= viewportHeight - padding) {
    // Place neatly below wide cards (like dashboard stats grid)
    left = targetRect.left;
    top = targetBottom + gap;
  } else if (targetRect.top - gap - estimatedCardHeight >= padding) {
    // Or place above if there is more room on top
    left = targetRect.left;
    top = targetRect.top - gap - estimatedCardHeight;
  } else {
    return {
      centered: true,
      top: padding,
      left: padding,
      width: clampedWidth,
    };
  }

  const maxLeft = Math.max(padding, viewportWidth - clampedWidth - padding);
  const maxTop = Math.max(padding, viewportHeight - estimatedCardHeight - padding);

  return {
    centered: false,
    left: Math.max(padding, Math.min(left, maxLeft)),
    top: Math.max(padding, Math.min(top, maxTop)),
    width: clampedWidth,
  };
}

/**
 * Formats step progress label such as "1/5" .. "5/5".
 */
export function formatOnboardingProgress(
  currentIndex: number,
  totalSteps: number
): string {
  const safeTotal = Math.max(1, totalSteps);
  const safeStep = Math.min(safeTotal, Math.max(1, currentIndex + 1));
  return `${safeStep}/${safeTotal}`;
}
