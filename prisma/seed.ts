import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting seed...");

  // ─── Universities ─────────────────────────────────
  const universities = await Promise.all([
    prisma.university.upsert({
      where: { domain: "ui.ac.id" },
      update: {},
      create: { name: "Universitas Indonesia", domain: "ui.ac.id" },
    }),
    prisma.university.upsert({
      where: { domain: "itb.ac.id" },
      update: {},
      create: { name: "Institut Teknologi Bandung", domain: "itb.ac.id" },
    }),
    prisma.university.upsert({
      where: { domain: "ugm.ac.id" },
      update: {},
      create: { name: "Universitas Gadjah Mada", domain: "ugm.ac.id" },
    }),
  ]);
  console.log(`✅ ${universities.length} universities seeded`);

  // ─── Categories ───────────────────────────────────
  const categoryData = [
    { name: "Elektronik dan Gadget", slug: "elektronik", icon: "laptop", sortOrder: 1 },
    { name: "Fotografi dan Videografi", slug: "fotografi-video", icon: "camera", sortOrder: 2 },
    { name: "Perlengkapan Kuliah", slug: "peralatan-akademik", icon: "book", sortOrder: 3 },
    { name: "Olahraga", slug: "olahraga", icon: "activity", sortOrder: 4 },
    { name: "Camping dan Outdoor", slug: "camping-outdoor", icon: "tent", sortOrder: 5 },
    { name: "Kendaraan", slug: "kendaraan", icon: "bike", sortOrder: 6 },
    { name: "Perlengkapan Acara", slug: "perlengkapan-acara", icon: "mic", sortOrder: 7 },
    { name: "Perlengkapan Organisasi", slug: "perlengkapan-organisasi", icon: "users", sortOrder: 8 },
    { name: "Lainnya", slug: "lainnya", icon: "package", sortOrder: 9 },
  ];

  const categories: Record<string, any> = {};
  for (const cat of categoryData) {
    const c = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, icon: cat.icon, sortOrder: cat.sortOrder },
      create: cat,
    });
    categories[cat.slug] = c;
  }
  console.log(`✅ ${categoryData.length} categories seeded`);

  // ─── Admin User ───────────────────────────────────
  const adminHash = await bcrypt.hash("Admin123!", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@rentara.ac.id" },
    update: {},
    create: {
      name: "Admin Rentara",
      email: "admin@rentara.ac.id",
      passwordHash: adminHash,
      role: "ADMIN",
      status: "ACTIVE",
      universityId: universities[0].id,
    },
  });
  console.log(`✅ Admin user: ${admin.email}`);

  // ─── Regular Users ────────────────────────────────
  const userHash = await bcrypt.hash("User1234!", 10);

  const user1 = await prisma.user.upsert({
    where: { email: "budi.santoso@ui.ac.id" },
    update: {},
    create: {
      name: "Budi Santoso",
      email: "budi.santoso@ui.ac.id",
      passwordHash: userHash,
      phone: "08123456789",
      bio: "Mahasiswa Teknik Informatika, suka fotografi dan teknologi.",
      role: "USER",
      status: "ACTIVE",
      universityId: universities[0].id,
      studentId: "2021010001",
      latitude: -6.3627,
      longitude: 106.827,
      locationUpdatedAt: new Date(),
    },
  });

  const user2 = await prisma.user.upsert({
    where: { email: "sari.dewi@itb.ac.id" },
    update: {},
    create: {
      name: "Sari Dewi",
      email: "sari.dewi@itb.ac.id",
      passwordHash: userHash,
      phone: "08234567890",
      bio: "Mahasiswi Desain Komunikasi Visual.",
      role: "USER",
      status: "ACTIVE",
      universityId: universities[1].id,
      studentId: "2021020001",
      latitude: -6.8915,
      longitude: 107.6107,
      locationUpdatedAt: new Date(),
    },
  });

  const user3 = await prisma.user.upsert({
    where: { email: "andi.prasetyo@ugm.ac.id" },
    update: {},
    create: {
      name: "Andi Prasetyo",
      email: "andi.prasetyo@ugm.ac.id",
      passwordHash: userHash,
      phone: "08345678901",
      bio: "Mahasiswa Fisika, aktif di berbagai organisasi kampus.",
      role: "USER",
      status: "ACTIVE",
      universityId: universities[2].id,
      studentId: "2021030001",
      latitude: -7.7714,
      longitude: 110.3775,
      locationUpdatedAt: new Date(),
    },
  });

  const pendingUser = await prisma.user.upsert({
    where: { email: "maya.lestari@ui.ac.id" },
    update: {},
    create: {
      name: "Maya Lestari",
      email: "maya.lestari@ui.ac.id",
      passwordHash: userHash,
      role: "USER",
      status: "PENDING_VERIFICATION",
      universityId: universities[0].id,
    },
  });

  console.log(`✅ 4 regular users seeded`);

  // ─── Products ─────────────────────────────────────
  function slug(title: string) {
    return title.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-") + "-" + Date.now().toString(36).slice(-4);
  }

  const productsData = [
    {
      ownerId: user1.id,
      categoryId: categories["fotografi-video"].id,
      title: "Kamera DSLR Canon EOS 600D",
      description: "Kamera DSLR Canon EOS 600D dalam kondisi baik. Disertai lensa kit 18-55mm, tas kamera, charger, dan 2 baterai. Cocok untuk fotografi event, dokumentasi, dan tugas kampus.",
      condition: "GOOD" as const,
      pricePerDay: 75000,
      depositAmount: 500000,
      location: "Kampus UI Depok, Gedung Teknik",
      status: "ACTIVE" as const,
    },
    {
      ownerId: user1.id,
      categoryId: categories["elektronik"].id,
      title: "Laptop Lenovo ThinkPad X1 Carbon",
      description: "Laptop bisnis Lenovo ThinkPad X1 Carbon Gen 9. Prosesor Intel Core i7, RAM 16GB, SSD 512GB. Layar 14 inci Full HD. Baterai tahan lama. Ideal untuk presentasi, coding, dan proyek kampus.",
      condition: "LIKE_NEW" as const,
      pricePerDay: 150000,
      depositAmount: 1000000,
      location: "Kampus UI Depok",
      status: "ACTIVE" as const,
    },
    {
      ownerId: user2.id,
      categoryId: categories["fotografi-video"].id,
      title: "Tripod Kamera Professional Manfrotto",
      description: "Tripod kamera professional merek Manfrotto dengan kepala ball joint. Tinggi maksimal 170cm. Cocok untuk fotografi dan videografi outdoor. Ringan dan mudah dibawa.",
      condition: "GOOD" as const,
      pricePerDay: 25000,
      depositAmount: 150000,
      location: "Kampus ITB Bandung",
      status: "ACTIVE" as const,
    },
    {
      ownerId: user2.id,
      categoryId: categories["perlengkapan-acara"].id,
      title: "Proyektor Portable Epson EB-X41",
      description: "Proyektor Epson EB-X41 dengan brightness 3600 lumens. Resolusi XGA 1024x768. Disertai kabel HDMI, VGA, remote, dan tas. Sangat cocok untuk presentasi dan seminar kampus.",
      condition: "GOOD" as const,
      pricePerDay: 100000,
      depositAmount: 500000,
      location: "Kampus ITB Bandung",
      status: "ACTIVE" as const,
    },
    {
      ownerId: user3.id,
      categoryId: categories["perlengkapan-acara"].id,
      title: "Speaker Portable JBL PartyBox 110",
      description: "Speaker Bluetooth portable JBL PartyBox 110. Output 160W dengan bass yang kuat. Tahan air, cocok untuk event outdoor maupun indoor. Baterai hingga 12 jam.",
      condition: "LIKE_NEW" as const,
      pricePerDay: 80000,
      depositAmount: 300000,
      location: "Kampus UGM Yogyakarta",
      status: "ACTIVE" as const,
    },
    {
      ownerId: user3.id,
      categoryId: categories["peralatan-akademik"].id,
      title: "Papan Tulis Portable Whiteboard A1",
      description: "Papan tulis portable ukuran A1 dengan kaki penyangga yang dapat dilipat. Disertai marker dan penghapus. Ideal untuk diskusi kelompok, bimbingan belajar, dan presentasi kecil.",
      condition: "GOOD" as const,
      pricePerDay: 15000,
      depositAmount: 100000,
      location: "Kampus UGM Yogyakarta",
      status: "ACTIVE" as const,
    },
    {
      ownerId: user1.id,
      categoryId: categories["olahraga"].id,
      title: "Tenda Camping 4 Orang Coleman",
      description: "Tenda camping Coleman untuk 4 orang. Waterproof, pemasangan mudah sekitar 10 menit. Disertai matras dan peg tenda. Cocok untuk kegiatan outdoor dan orientasi mahasiswa.",
      condition: "GOOD" as const,
      pricePerDay: 60000,
      depositAmount: 300000,
      location: "Kampus UI Depok",
      status: "ACTIVE" as const,
    },
    {
      ownerId: user2.id,
      categoryId: categories["elektronik"].id,
      title: "Microphone Kondenser Audio Technica AT2020",
      description: "Mikrofon kondenser studio berkualitas tinggi. Cocok untuk rekaman vokal, podcast, dan presentasi. Disertai shock mount, kabel XLR, dan stand desktop.",
      condition: "LIKE_NEW" as const,
      pricePerDay: 50000,
      depositAmount: 200000,
      location: "Kampus ITB Bandung",
      status: "ACTIVE" as const,
    },
    {
      ownerId: user3.id,
      categoryId: categories["perlengkapan-organisasi"].id,
      title: "Paket Perlengkapan Rapat (Flip Chart + Spidol)",
      description: "Paket lengkap untuk rapat dan workshop: flip chart A1 beserta standnya, 12 spidol warna-warni, penggaris besar, dan sticky notes. Sempurna untuk brainstorming dan pertemuan organisasi.",
      condition: "GOOD" as const,
      pricePerDay: 30000,
      depositAmount: 150000,
      location: "Kampus UGM Yogyakarta",
      status: "ACTIVE" as const,
    },
    {
      ownerId: user1.id,
      categoryId: categories["fotografi-video"].id,
      title: "GoPro Hero 10 Black + Aksesoris",
      description: "Action camera GoPro Hero 10 Black dengan stabilisasi HyperSmooth 4.0. Disertai berbagai mount (helm, chest, selfie stick), 2 baterai cadangan, dan housing waterproof.",
      condition: "LIKE_NEW" as const,
      pricePerDay: 90000,
      depositAmount: 500000,
      location: "Kampus UI Depok",
      status: "ACTIVE" as const,
    },
  ];

  let productCount = 0;
  for (const p of productsData) {
    const existing = await prisma.product.findFirst({ where: { title: p.title, ownerId: p.ownerId } });
    if (!existing) {
      await prisma.product.create({
        data: { ...p, slug: slug(p.title) },
      });
      productCount++;
    }
  }
  console.log(`✅ ${productCount} products seeded`);

  console.log("\n🎉 Seed completed successfully!");
  console.log("\n📋 Test Accounts:");
  console.log("  Admin:  admin@rentara.ac.id  / Admin123!");
  console.log("  User 1: budi.santoso@ui.ac.id / User1234!");
  console.log("  User 2: sari.dewi@itb.ac.id  / User1234!");
  console.log("  User 3: andi.prasetyo@ugm.ac.id / User1234!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
