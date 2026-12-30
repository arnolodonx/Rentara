import { NextRequest } from "next/server";
import {
  errorResponse,
  notFoundError,
  requireAuth,
  serverError,
  successResponse,
} from "@/lib/api-utils";
import { notificationIdSchema } from "@/lib/validations";
import * as notificationService from "@/services/notification.service";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const parsedId = notificationIdSchema.safeParse(params?.id ?? "");
    if (!parsedId.success) {
      return errorResponse("VALIDATION_ERROR", "ID notifikasi tidak valid.", 400);
    }

    const deleted = await notificationService.deleteUserNotification(
      parsedId.data,
      user!.id
    );
    if (!deleted) {
      return notFoundError("Notifikasi tidak ditemukan atau bukan milik Anda.");
    }

    return successResponse(deleted);
  } catch (err) {
    console.error("DELETE /api/v1/notifications/[id] error:", err);
    return serverError();
  }
}
