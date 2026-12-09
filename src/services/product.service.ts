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

export async function getUserProducts(ownerId: string, params: { page?: number; limit?: number; status?: ProductStatus }) {
  const { page = 1, limit = 20, status } = params;
  const where: Prisma.ProductWhereInput = { ownerId };
  if (status) where.status = status;

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        _count: { select: { bookings: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return { products, total };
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
