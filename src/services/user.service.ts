import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    include: { university: true },
  });
}

export async function getUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
}

export async function updateProfile(
  userId: string,
  data: { name?: string; email?: string; phone?: string; address?: string; bio?: string; universityId?: string; studentId?: string }
) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      ...data,
      ...(data.address !== undefined ? { address: data.address || null } : {}),
    },
    include: { university: true },
  });
}

export async function updateAvatarUrl(userId: string, avatarUrl: string | null) {
  return prisma.user.update({
    where: { id: userId },
    data: { avatarUrl },
    select: { id: true, avatarUrl: true },
  });
}

export async function getUserStats(userId: string) {
  const [productCount, rentalCount, reviewCount] = await Promise.all([
    prisma.product.count({ where: { ownerId: userId } }),
    prisma.booking.count({ where: { renterId: userId } }),
    prisma.review.count({ where: { authorId: userId } }),
  ]);
  return { productCount, rentalCount, reviewCount };
}

export async function listUsers(params: {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: string;
}) {
  const { page = 1, limit = 20, search, role, status } = params;
  const where: Prisma.UserWhereInput = {};

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }
  if (role) where.role = role as any;
  if (status) where.status = status as any;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: { university: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return { users: users.map(({ passwordHash, ...u }) => u), total };
}
