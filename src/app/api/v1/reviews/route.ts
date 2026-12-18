import { NextRequest } from "next/server";
import { successResponse, createdResponse, errorResponse, validationError, requireAuth, businessRuleError } from "@/lib/api-utils";
import { createReviewSchema } from "@/lib/validations";
import { prisma } from "@/lib/prisma";
import { getPaginationMeta } from "@/lib/utils";
import * as notificationService from "@/services/notification.service";

export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const body = await request.json();
    const parsed = createReviewSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const booking = await prisma.booking.findUnique({
      where: { id: parsed.data.bookingId },
      include: { product: { select: { title: true } } },
    });
    if (!booking) return errorResponse("NOT_FOUND", "Booking tidak ditemukan.", 404);
    if (booking.status !== "COMPLETED") return businessRuleError("NOT_COMPLETED", "Ulasan hanya dapat diberikan setelah transaksi selesai.");
    if (booking.renterId !== user!.id && booking.ownerId !== user!.id) return errorResponse("FORBIDDEN", "Anda tidak terlibat dalam transaksi ini.", 403);

    const expectedTargetId = user!.id === booking.renterId ? booking.ownerId : booking.renterId;
    if (parsed.data.targetId !== expectedTargetId) {
      return businessRuleError("INVALID_TARGET", "Penerima ulasan harus pihak lawan dalam transaksi.");
    }

    const existing = await prisma.review.findUnique({
      where: { bookingId_authorId: { bookingId: parsed.data.bookingId, authorId: user!.id } },
    });
    if (existing) return businessRuleError("DUPLICATE_REVIEW", "Anda sudah memberikan ulasan untuk booking ini.");

    const review = await prisma.review.create({
      data: {
        bookingId: parsed.data.bookingId,
        authorId: user!.id,
        targetId: expectedTargetId,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      },
      include: { author: { select: { id: true, name: true } } },
    });

    try {
      await notificationService.createNotification({
        userId: expectedTargetId,
        type: "REVIEW_RECEIVED",
        title: "Ulasan Baru Diterima",
        message: `${review.author.name} memberikan rating ${parsed.data.rating}/5 untuk transaksi "${booking.product.title}".`,
        link: `/bookings/${booking.id}`,
      });
    } catch {}

    return createdResponse(review);
  } catch (err) {
    console.error("POST /api/v1/reviews error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}

export async function GET(request: NextRequest) {
  try {
    const targetId = request.nextUrl.searchParams.get("targetId");
    const page = parseInt(request.nextUrl.searchParams.get("page") || "1");
    const limit = parseInt(request.nextUrl.searchParams.get("limit") || "10");

    const where = targetId ? { targetId } : {};
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          author: { select: { id: true, name: true, avatarUrl: true } },
          booking: { select: { product: { select: { title: true } } } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.review.count({ where }),
    ]);

    return successResponse({ reviews, pagination: getPaginationMeta(total, page, limit) });
  } catch (err) {
    console.error("GET /api/v1/reviews error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
