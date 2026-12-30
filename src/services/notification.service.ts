import { prisma } from "@/lib/prisma";
import type { NotificationType } from "@prisma/client";

export async function createNotification(
  userId: string,
  type: NotificationType,
  title: string,
  body: string,
  link?: string
) {
  return prisma.notification.create({
    data: { userId, type, title, body, link },
  });
}

export async function getUserNotifications(userId: string, page = 1, limit = 20) {
  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.notification.count({ where: { userId } }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  return { notifications, total, unreadCount };
}

export async function getUnreadCount(userId: string) {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export async function markAsRead(notificationId: string, userId: string) {
  return prisma.notification.updateMany({
    where: { id: notificationId, userId },
    data: { readAt: new Date() },
  });
}

export async function markAllAsRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}

export async function deleteUserNotification(notificationId: string, userId: string) {
  const result = await prisma.notification.deleteMany({
    where: { id: notificationId, userId },
  });
  if (result.count === 0) {
    return null;
  }

  const unreadCount = await getUnreadCount(userId);
  return { deletedId: notificationId, unreadCount };
}

export async function notifyBookingRequest(booking: { ownerId: string; id: string; product?: { title: string } }) {
  return createNotification(
    booking.ownerId,
    "BOOKING_REQUEST",
    "Permintaan Sewa Baru",
    `Ada permintaan sewa untuk ${booking.product?.title || "produk Anda"}.`,
    `/bookings/${booking.id}`
  );
}

export async function notifyBookingApproved(booking: { renterId: string; id: string; product?: { title: string } }) {
  return createNotification(
    booking.renterId,
    "BOOKING_APPROVED",
    "Booking Disetujui",
    `Booking Anda untuk ${booking.product?.title || "produk"} telah disetujui. Silakan lakukan pembayaran.`,
    `/bookings/${booking.id}`
  );
}

export async function notifyBookingRejected(booking: { renterId: string; id: string; product?: { title: string } }) {
  return createNotification(
    booking.renterId,
    "BOOKING_REJECTED",
    "Booking Ditolak",
    `Booking Anda untuk ${booking.product?.title || "produk"} ditolak oleh pemilik.`,
    `/bookings/${booking.id}`
  );
}
