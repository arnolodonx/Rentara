import { NextRequest } from "next/server";
import { successResponse, errorResponse, requireAuth } from "@/lib/api-utils";
import * as notificationService from "@/services/notification.service";
import { getPaginationMeta } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const page = parseInt(request.nextUrl.searchParams.get("page") || "1");
    const limit = parseInt(request.nextUrl.searchParams.get("limit") || "20");

    const { notifications, total, unreadCount } = await notificationService.getUserNotifications(user!.id, page, limit);
    return successResponse({ notifications, unreadCount, pagination: getPaginationMeta(total, page, limit) });
  } catch (err) {
    console.error("GET /api/v1/notifications error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const body = await request.json();
    if (body.markAllRead) {
      await notificationService.markAllAsRead(user!.id);
    } else if (body.notificationId) {
      await notificationService.markAsRead(body.notificationId, user!.id);
    }

    const unreadCount = await notificationService.getUnreadCount(user!.id);
    return successResponse({ success: true, unreadCount });
  } catch (err) {
    console.error("PATCH /api/v1/notifications error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
