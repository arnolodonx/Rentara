import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/utils";
import type { Prisma, ProductStatus, ProductCondition } from "@prisma/client";

export async function createProduct(
  ownerId: string,
  data: {
    title: string;
    categoryId: string;
    description: string;
    condition: ProductCondition;
    pricePerDay: number;
    depositAmount?: number;
    location: string;
  }
) {
  const slug = generateSlug(data.title);
  return prisma.product.create({
    data: {
      ...data,
      slug,
      ownerId,
      depositAmount: data.depositAmount ?? 0,
      status: "ACTIVE",
    },
    include: { category: true, images: true, owner: { select: { id: true, name: true, email: true, avatarUrl: true } } },
  });
}

export async function updateProduct(
  productId: string,
  ownerId: string,
  data: Partial<{
    title: string;
    categoryId: string;
    description: string;
    condition: ProductCondition;
    pricePerDay: number;
    depositAmount: number;
    location: string;
    status: ProductStatus;
  }>
) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new Error("PRODUCT_NOT_FOUND");
  if (product.ownerId !== ownerId) throw new Error("FORBIDDEN");

  const updateData: any = { ...data };
  if (data.title) updateData.slug = generateSlug(data.title);

  return prisma.product.update({
    where: { id: productId },
    data: updateData,
    include: { category: true, images: true },
  });
}

export async function getProductById(id: string) {
  return prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      owner: { select: { id: true, name: true, avatarUrl: true, createdAt: true, status: true } },
      _count: { select: { bookings: true } },
    },
  });
}

export async function getProductBySlug(slug: string) {
  return prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      owner: {
        select: {
          id: true, name: true, avatarUrl: true, createdAt: true, status: true,
          reviewsReceived: { select: { rating: true }, take: 100 },
        },
      },
    },
  });
}

export async function listProducts(params: {
  page?: number;
  limit?: number;
  q?: string;
  category?: string;
  condition?: ProductCondition;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  location?: string;
}) {
  const { page = 1, limit = 12, q, category, condition, minPrice, maxPrice, sort = "newest", location } = params;

  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
    isAvailable: true,
  };

  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }
  if (category) where.category = { slug: category };
  if (condition) where.condition = condition;
  if (minPrice || maxPrice) {
    where.pricePerDay = {};
    if (minPrice) where.pricePerDay.gte = minPrice;
    if (maxPrice) where.pricePerDay.lte = maxPrice;
  }
  if (location) where.location = { contains: location, mode: "insensitive" };

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "price_asc" ? { pricePerDay: "asc" } :
    sort === "price_desc" ? { pricePerDay: "desc" } :
    sort === "oldest" ? { createdAt: "asc" } :
    sort === "popular" ? { viewCount: "desc" } :
    { createdAt: "desc" };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        owner: { select: { id: true, name: true, avatarUrl: true } },
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return { products, total };
}

export type ProductPriceRange =
  | "under_50k"
  | "50k_100k"
  | "100k_250k"
  | "250k_500k"
  | "above_500k";
export type ProductAvailabilityFilter = "AVAILABLE" | "RENTED" | "UNAVAILABLE";
export type MyProductsSort = "newest" | "oldest" | "price_asc" | "price_desc" | "name_asc";

const RENTED_BOOKING_STATUSES = ["ON_RENTAL", "RETURN_PENDING"] as const;

export function resolveProductAvailability(product: {
  status: ProductStatus;
  isAvailable: boolean;
  bookings: { id: string }[];
}): ProductAvailabilityFilter {
  if (product.bookings.length > 0) return "RENTED";
  if (product.status === "ACTIVE" && product.isAvailable) return "AVAILABLE";
  return "UNAVAILABLE";
}

export async function getUserProducts(
  ownerId: string,
  params: {
    page?: number;
    limit?: number;
    q?: string;
    category?: string;
    priceRange?: ProductPriceRange;
    availability?: ProductAvailabilityFilter;
    status?: ProductStatus;
    sort?: MyProductsSort;
  }
) {
  const {
    page = 1,
    limit = 12,
    q,
    category,
    priceRange,
    availability,
    status,
    sort = "newest",
  } = params;

  const conditions: Prisma.ProductWhereInput[] = [{ ownerId }];

  if (status) {
    conditions.push({ status });
  }
  if (q) {
    conditions.push({
      title: { contains: q, mode: "insensitive" },
    });
  }
  if (category) {
    conditions.push({
      category: { slug: category },
    });
  }
  if (priceRange === "under_50k") {
    conditions.push({ pricePerDay: { lt: 50000 } });
  } else if (priceRange === "50k_100k") {
    conditions.push({ pricePerDay: { gte: 50000, lte: 100000 } });
  } else if (priceRange === "100k_250k") {
    conditions.push({ pricePerDay: { gte: 100000, lte: 250000 } });
  } else if (priceRange === "250k_500k") {
    conditions.push({ pricePerDay: { gte: 250000, lte: 500000 } });
  } else if (priceRange === "above_500k") {
    conditions.push({ pricePerDay: { gt: 500000 } });
  }

  if (availability === "RENTED") {
    conditions.push({
      bookings: { some: { status: { in: [...RENTED_BOOKING_STATUSES] } } },
    });
  } else if (availability === "AVAILABLE") {
    conditions.push({
      status: "ACTIVE",
      isAvailable: true,
      bookings: { none: { status: { in: [...RENTED_BOOKING_STATUSES] } } },
    });
  } else if (availability === "UNAVAILABLE") {
    conditions.push({
      bookings: { none: { status: { in: [...RENTED_BOOKING_STATUSES] } } },
      OR: [{ status: { not: "ACTIVE" } }, { isAvailable: false }],
    });
  }

  const where: Prisma.ProductWhereInput =
    conditions.length === 1 ? conditions[0] : { AND: conditions };

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "oldest"
      ? { createdAt: "asc" }
      : sort === "price_asc"
        ? { pricePerDay: "asc" }
        : sort === "price_desc"
          ? { pricePerDay: "desc" }
          : sort === "name_asc"
            ? { title: "asc" }
            : { createdAt: "desc" };

  const [rows, total, totalOwned] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        owner: { select: { id: true, name: true } },
        bookings: {
          where: { status: { in: [...RENTED_BOOKING_STATUSES] } },
          select: { id: true, status: true },
          take: 1,
        },
        _count: { select: { bookings: true } },
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
    prisma.product.count({ where: { ownerId } }),
  ]);

  const products = rows.map((p) => ({
    ...p,
    availabilityStatus: resolveProductAvailability(p),
  }));

  return { products, total, totalOwned };
}

export async function changeProductStatus(productId: string, ownerId: string, status: ProductStatus) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new Error("PRODUCT_NOT_FOUND");
  if (product.ownerId !== ownerId) throw new Error("FORBIDDEN");

  return prisma.product.update({
    where: { id: productId },
    data: { status },
  });
}

export async function listAvailabilityBlocks(productId: string) {
  return prisma.availabilityBlock.findMany({
    where: { productId },
    orderBy: { startAt: "asc" },
  });
}

export async function createAvailabilityBlock(
  productId: string,
  ownerId: string,
  data: { startAt: string; endAt: string; reason?: string }
) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new Error("PRODUCT_NOT_FOUND");
  if (product.ownerId !== ownerId) throw new Error("FORBIDDEN");

  const startAt = new Date(data.startAt);
  const endAt = new Date(data.endAt);
  if (endAt <= startAt) throw new Error("INVALID_DATE_RANGE");

  return prisma.availabilityBlock.create({
    data: {
      productId,
      startAt,
      endAt,
      reason: data.reason || null,
    },
  });
}

export async function deleteAvailabilityBlock(
  productId: string,
  blockId: string,
  ownerId: string
) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new Error("PRODUCT_NOT_FOUND");
  if (product.ownerId !== ownerId) throw new Error("FORBIDDEN");

  const block = await prisma.availabilityBlock.findFirst({
    where: { id: blockId, productId },
  });
  if (!block) throw new Error("BLOCK_NOT_FOUND");

  await prisma.availabilityBlock.delete({ where: { id: blockId } });
  return { deleted: true };
}
