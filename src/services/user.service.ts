import { prisma } from "@/lib/prisma";
import { calculateBearingDeg, calculateDistanceKm, formatDistance } from "@/lib/geo";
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
  data: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    latitude?: number | null;
    longitude?: number | null;
    bio?: string;
    universityId?: string | null;
    universityName?: string;
    studentId?: string;
  }
) {
  const hasCoordinates = data.latitude !== undefined && data.longitude !== undefined;
  const { universityName, ...rest } = data;

  let universityUpdate: { universityId?: string | null; universityName?: string | null } = {};
  if (universityName !== undefined) {
    const trimmed = universityName.trim();
    if (!trimmed) {
      universityUpdate = { universityId: null, universityName: null };
    } else {
      const matched = await prisma.university.findFirst({
        where: { name: { equals: trimmed, mode: "insensitive" } },
        select: { id: true, name: true },
      });
      if (matched) {
        universityUpdate = { universityId: matched.id, universityName: matched.name };
      } else {
        universityUpdate = { universityId: null, universityName: trimmed };
      }
    }
  }

  return prisma.user.update({
    where: { id: userId },
    data: {
      ...rest,
      ...universityUpdate,
      ...(data.address !== undefined ? { address: data.address || null } : {}),
      ...(hasCoordinates
        ? {
            locationUpdatedAt:
              data.latitude !== null && data.longitude !== null ? new Date() : null,
          }
        : {}),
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

export async function getUserOnboardingStatus(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      hasCompletedOnboarding: true,
      onboardingCompletedAt: true,
    },
  });
}

export async function updateOnboardingStatus(userId: string, completed: boolean) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      hasCompletedOnboarding: completed,
      onboardingCompletedAt: completed ? new Date() : null,
    },
    select: {
      id: true,
      hasCompletedOnboarding: true,
      onboardingCompletedAt: true,
    },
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

export async function findNearbyUsers(
  currentUserId: string,
  params: { lat?: number; lng?: number; radiusKm?: number; limit?: number }
) {
  const limit = params.limit ?? 20;

  let originLat = params.lat ?? null;
  let originLng = params.lng ?? null;
  let originSource: "query" | "profile" | null =
    originLat !== null && originLng !== null ? "query" : null;

  if (originLat === null || originLng === null) {
    const me = await prisma.user.findUnique({
      where: { id: currentUserId },
      select: { latitude: true, longitude: true },
    });
    if (me?.latitude != null && me?.longitude != null) {
      originLat = me.latitude;
      originLng = me.longitude;
      originSource = "profile";
    }
  }

  if (originLat === null || originLng === null) {
    return {
      hasOrigin: false,
      origin: null,
      users: [],
    };
  }

  const candidates = await prisma.user.findMany({
    where: {
      id: { not: currentUserId },
      status: "ACTIVE",
      latitude: { not: null },
      longitude: { not: null },
    },
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      bio: true,
      status: true,
      latitude: true,
      longitude: true,
      locationUpdatedAt: true,
      universityName: true,
      university: { select: { name: true } },
      products: {
        where: { status: "ACTIVE", isAvailable: true },
        orderBy: { createdAt: "desc" },
        take: 3,
        select: {
          id: true,
          title: true,
          slug: true,
          pricePerDay: true,
        },
      },
      _count: {
        select: {
          products: { where: { status: "ACTIVE", isAvailable: true } },
        },
      },
    },
  });

  const nearby = candidates
    .map((u) => {
      const distanceKm = calculateDistanceKm(
        originLat!,
        originLng!,
        u.latitude!,
        u.longitude!
      );
      const bearingDeg = calculateBearingDeg(
        originLat!,
        originLng!,
        u.latitude!,
        u.longitude!
      );
      return {
        id: u.id,
        name: u.name,
        avatarUrl: u.avatarUrl,
        bio: u.bio,
        status: u.status,
        universityName: u.university?.name ?? u.universityName ?? null,
        distanceKm: Number(distanceKm.toFixed(2)),
        distanceLabel: formatDistance(distanceKm),
        bearingDeg: Math.round(bearingDeg),
        locationUpdatedAt: u.locationUpdatedAt?.toISOString() ?? null,
        activeProductsCount: u._count.products,
        products: u.products,
      };
    })
    .filter((u) => params.radiusKm === undefined || u.distanceKm <= params.radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);

  return {
    hasOrigin: true,
    origin: {
      latitude: originLat,
      longitude: originLng,
      source: originSource,
    },
    users: nearby,
  };
}
