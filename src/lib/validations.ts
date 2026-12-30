import { z } from "zod";

// ─── Auth Schemas ─────────────────────────────────────

export const registerSchema = z.object({
  name: z
    .string()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama maksimal 100 karakter")
    .trim(),
  email: z
    .string()
    .email("Format email tidak valid")
    .max(255, "Email terlalu panjang")
    .transform((v) => v.toLowerCase().trim()),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(128, "Password maksimal 128 karakter")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Password harus mengandung huruf besar, huruf kecil, dan angka"
    ),
  phone: z
    .string()
    .regex(/^(\+62|08)\d{8,13}$/, "Format nomor telepon tidak valid")
    .optional()
    .or(z.literal("")),
  universityId: z.string().cuid("Perguruan tinggi tidak valid").optional().or(z.literal("")),
  studentId: z
    .string()
    .max(50, "NIM maksimal 50 karakter")
    .trim()
    .optional()
    .or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(1, "Password tidak boleh kosong"),
});

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .min(2, "Nama minimal 2 karakter")
      .max(100, "Nama maksimal 100 karakter")
      .trim()
      .optional(),
    email: z
      .string()
      .email("Format email tidak valid")
      .max(255, "Email terlalu panjang")
      .transform((v) => v.toLowerCase().trim())
      .optional(),
    phone: z
      .string()
      .regex(/^(\+62|08)\d{8,13}$/, "Format nomor telepon tidak valid")
      .optional()
      .or(z.literal("")),
    address: z
      .string()
      .max(300, "Alamat maksimal 300 karakter")
      .trim()
      .optional()
      .or(z.literal("")),
    latitude: z
      .number()
      .min(-90, "Latitude harus antara -90 hingga 90")
      .max(90, "Latitude harus antara -90 hingga 90")
      .nullable()
      .optional(),
    longitude: z
      .number()
      .min(-180, "Longitude harus antara -180 hingga 180")
      .max(180, "Longitude harus antara -180 hingga 180")
      .nullable()
      .optional(),
    bio: z.string().max(500, "Bio maksimal 500 karakter").optional(),
    universityId: z.string().cuid().nullable().optional(),
    universityName: z
      .string()
      .trim()
      .max(150, "Nama perguruan tinggi maksimal 150 karakter")
      .optional()
      .or(z.literal("")),
    studentId: z.string().max(50).optional(),
  })
  .refine(
    (data) => {
      const hasLat = data.latitude !== undefined;
      const hasLng = data.longitude !== undefined;
      if (!hasLat && !hasLng) return true;
      if (data.latitude === null && data.longitude === null) return true;
      return typeof data.latitude === "number" && typeof data.longitude === "number";
    },
    { message: "Latitude dan longitude harus diisi atau dihapus bersamaan" }
  );

// ─── Product Schemas ──────────────────────────────────

export const createProductSchema = z.object({
  title: z
    .string()
    .min(5, "Judul minimal 5 karakter")
    .max(200, "Judul maksimal 200 karakter")
    .trim(),
  categoryId: z.string().cuid("Kategori tidak valid"),
  description: z
    .string()
    .min(20, "Deskripsi minimal 20 karakter")
    .max(5000, "Deskripsi maksimal 5000 karakter"),
  condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"], {
    errorMap: () => ({ message: "Kondisi tidak valid" }),
  }),
  pricePerDay: z
    .number()
    .int("Harga harus bilangan bulat")
    .min(1000, "Harga minimal Rp 1.000")
    .max(100_000_000, "Harga maksimal Rp 100.000.000"),
  depositAmount: z
    .number()
    .int("Deposit harus bilangan bulat")
    .min(0, "Deposit tidak boleh negatif")
    .max(100_000_000, "Deposit maksimal Rp 100.000.000")
    .default(0),
  location: z
    .string()
    .min(3, "Lokasi minimal 3 karakter")
    .max(200, "Lokasi maksimal 200 karakter"),
});

export const updateProductSchema = createProductSchema.partial().extend({
  status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]).optional(),
});

export const availabilityBlockSchema = z
  .object({
    startAt: z.string().datetime("Format tanggal mulai tidak valid"),
    endAt: z.string().datetime("Format tanggal selesai tidak valid"),
    reason: z.string().trim().max(200, "Alasan maksimal 200 karakter").optional(),
  })
  .refine((data) => new Date(data.endAt) > new Date(data.startAt), {
    message: "Tanggal selesai harus setelah tanggal mulai",
    path: ["endAt"],
  });

// ─── Booking Schemas ──────────────────────────────────

export const createBookingSchema = z
  .object({
    productId: z.string().cuid("Produk tidak valid"),
    startAt: z.string().datetime("Format tanggal mulai tidak valid"),
    endAt: z.string().datetime("Format tanggal selesai tidak valid"),
    renterNote: z.string().max(1000, "Catatan maksimal 1000 karakter").optional(),
  })
  .refine(
    (data) => new Date(data.endAt) > new Date(data.startAt),
    { message: "Tanggal selesai harus setelah tanggal mulai", path: ["endAt"] }
  );

export const bookingActionSchema = z.object({
  note: z.string().max(1000, "Catatan maksimal 1000 karakter").optional(),
});

export const rejectBookingSchema = z.object({
  reason: z
    .string()
    .min(1, "Alasan penolakan wajib diisi")
    .max(1000, "Alasan maksimal 1000 karakter"),
});

export const bookingsQuerySchema = z
  .object({
    role: z.enum(["renter", "owner"]).default("renter"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    status: z
      .enum([
        "PENDING_OWNER",
        "REJECTED",
        "AWAITING_PAYMENT",
        "CONFIRMED",
        "READY_FOR_HANDOVER",
        "ON_RENTAL",
        "RETURN_PENDING",
        "COMPLETED",
        "CANCELLED",
        "EXPIRED",
        "DISPUTED",
      ])
      .optional(),
    q: z.string().trim().max(120, "Kata kunci maksimal 120 karakter").optional(),
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal mulai harus YYYY-MM-DD")
      .optional(),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal selesai harus YYYY-MM-DD")
      .optional(),
  })
  .refine(
    (data) => !data.startDate || !data.endDate || data.endDate >= data.startDate,
    { message: "Tanggal selesai harus sama atau setelah tanggal mulai", path: ["endDate"] }
  );

// ─── Payment Schemas ──────────────────────────────────

export const createPaymentSchema = z.object({
  bookingId: z.string().cuid("Booking tidak valid"),
  idempotencyKey: z
    .string()
    .min(1, "Idempotency key wajib")
    .max(255, "Idempotency key terlalu panjang"),
});

export const simulatePaymentSchema = z.object({
  outcome: z.enum(["SUCCESS", "FAILED"]).default("SUCCESS"),
  idempotencyKey: z
    .string()
    .min(1, "Idempotency key wajib")
    .max(255, "Idempotency key terlalu panjang")
    .optional(),
  reason: z.string().max(500, "Alasan maksimal 500 karakter").optional(),
});

// ─── Handover Schemas ─────────────────────────────────

export const handoverSchema = z.object({
  location: z.string().max(200).optional(),
  notes: z.string().max(1000).optional(),
  evidenceKeys: z.array(z.string().max(500)).max(5).optional(),
});

// ─── Return Schemas ───────────────────────────────────

export const returnInspectionSchema = z.object({
  damageFound: z.boolean(),
  damageNotes: z.string().max(2000).optional(),
  evidenceKeys: z.array(z.string().max(500)).max(5).optional(),
});

// ─── Dispute Schemas ──────────────────────────────────

export const createDisputeSchema = z.object({
  reason: z
    .string()
    .min(5, "Alasan minimal 5 karakter")
    .max(200, "Alasan maksimal 200 karakter"),
  description: z
    .string()
    .min(20, "Deskripsi minimal 20 karakter")
    .max(5000, "Deskripsi maksimal 5000 karakter"),
});

export const resolveDisputeSchema = z.object({
  status: z.enum([
    "RESOLVED_FAVOR_RENTER",
    "RESOLVED_FAVOR_OWNER",
    "RESOLVED_COMPROMISE",
    "CLOSED",
  ]),
  resolutionNote: z
    .string()
    .min(10, "Catatan resolusi minimal 10 karakter")
    .max(5000, "Catatan resolusi maksimal 5000 karakter"),
});

// ─── Review Schemas ───────────────────────────────────

export const createReviewSchema = z.object({
  bookingId: z.string().cuid("Booking tidak valid"),
  targetId: z.string().cuid("Target tidak valid"),
  rating: z
    .number()
    .int("Rating harus bilangan bulat")
    .min(1, "Rating minimal 1")
    .max(5, "Rating maksimal 5"),
  comment: z.string().max(2000, "Komentar maksimal 2000 karakter").optional(),
});

// ─── Pagination Schema ────────────────────────────────

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

export const searchSchema = paginationSchema.extend({
  q: z.string().max(200).optional(),
  category: z.string().optional(),
  condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sort: z
    .enum(["newest", "oldest", "price_asc", "price_desc", "popular"])
    .default("newest"),
  location: z.string().max(200).optional(),
});

export const myProductsQuerySchema = paginationSchema.extend({
  limit: z.coerce.number().int().min(1).max(100).default(12),
  q: z.string().trim().max(200).optional(),
  category: z.string().trim().max(100).optional(),
  priceRange: z
    .enum(["under_50k", "50k_100k", "100k_250k", "250k_500k", "above_500k"])
    .optional(),
  availability: z.enum(["AVAILABLE", "RENTED", "UNAVAILABLE"]).optional(),
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"]).optional(),
  sort: z
    .enum(["newest", "oldest", "price_asc", "price_desc", "name_asc"])
    .default("newest"),
});

// ─── Admin Schemas ────────────────────────────────────

export const verificationActionSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  reviewNote: z.string().max(1000).optional(),
});

export const moderationActionSchema = z.object({
  status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]),
  moderationNote: z.string().max(1000).optional(),
});

export const depositSettlementSchema = z
  .object({
    action: z.enum(["RELEASE", "DEDUCT"]),
    deductedAmount: z.coerce.number().int().min(0).optional(),
    reason: z.string().trim().max(1000).optional(),
  })
  .refine(
    (data) =>
      data.action === "RELEASE" ||
      ((data.deductedAmount ?? 0) > 0 && Boolean(data.reason && data.reason.length >= 5)),
    {
      message: "Pemotongan deposit memerlukan nominal > 0 dan alasan minimal 5 karakter",
      path: ["deductedAmount"],
    }
  );

// ─── Messaging Schemas ────────────────────────────────

export const startConversationSchema = z.object({
  recipientId: z.string().cuid("ID penerima tidak valid"),
  productId: z.string().cuid("ID produk tidak valid").optional(),
});

export const sendMessageSchema = z
  .object({
    conversationId: z.string().cuid("ID percakapan tidak valid").optional(),
    recipientId: z.string().cuid("ID penerima tidak valid").optional(),
    content: z
      .string()
      .trim()
      .min(1, "Pesan tidak boleh kosong")
      .max(2000, "Pesan maksimal 2000 karakter"),
    productId: z.string().cuid("ID produk tidak valid").optional(),
    bookingId: z.string().cuid("ID booking tidak valid").optional(),
  })
  .refine((data) => Boolean(data.conversationId || data.recipientId), {
    message: "conversationId atau recipientId wajib diisi",
  });

export const nearbyUsersQuerySchema = z
  .object({
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().min(0.5).max(2000).optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .refine(
    (data) =>
      (data.lat === undefined && data.lng === undefined) ||
      (data.lat !== undefined && data.lng !== undefined),
    { message: "Parameter lat dan lng harus dikirim bersamaan" }
  );

export const geoReverseQuerySchema = z.object({
  lat: z.coerce.number().min(-90, "Latitude tidak valid").max(90, "Latitude tidak valid"),
  lng: z.coerce.number().min(-180, "Longitude tidak valid").max(180, "Longitude tidak valid"),
});

export const geoSearchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, "Kata kunci pencarian minimal 2 karakter")
    .max(120, "Kata kunci pencarian terlalu panjang"),
});

export const updateOnboardingSchema = z.object({
  completed: z.boolean(),
});

export const notificationIdSchema = z
  .string()
  .trim()
  .min(1, "ID notifikasi tidak valid")
  .max(100, "ID notifikasi tidak valid");
