import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { auth } from "@/lib/auth";
type Role = "USER" | "ADMIN";

// ─── API Response Helpers ─────────────────────────────

export function successResponse<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function createdResponse<T>(data: T) {
  return NextResponse.json({ data }, { status: 201 });
}

export function errorResponse(
  code: string,
  message: string,
  status: number,
  details?: unknown
) {
  return NextResponse.json(
    { error: { code, message, details } },
    { status }
  );
}

export function validationError(error: ZodError) {
  const details = error.errors.map((e) => ({
    field: e.path.join("."),
    message: e.message,
  }));
  return errorResponse("VALIDATION_ERROR", "Data yang dikirim tidak valid.", 400, details);
}

export function unauthorizedError(message = "Anda belum masuk.") {
  return errorResponse("UNAUTHORIZED", message, 401);
}

export function forbiddenError(message = "Anda tidak memiliki akses.") {
  return errorResponse("FORBIDDEN", message, 403);
}

export function notFoundError(message = "Data tidak ditemukan.") {
  return errorResponse("NOT_FOUND", message, 404);
}

export function conflictError(code: string, message: string) {
  return errorResponse(code, message, 409);
}

export function businessRuleError(code: string, message: string) {
  return errorResponse(code, message, 422);
}

export function serverError(message = "Terjadi kesalahan server.") {
  return errorResponse("SERVER_ERROR", message, 500);
}

// ─── Auth Helpers ─────────────────────────────────────

export async function getAuthenticatedUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  return session.user;
}

export async function requireAuth() {
  const user = await getAuthenticatedUser();
  if (!user) return { user: null, error: unauthorizedError() };
  return { user, error: null };
}

export async function requireRole(role: Role) {
  const { user, error } = await requireAuth();
  if (error) return { user: null, error };
  if (user!.role !== role) return { user: null, error: forbiddenError() };
  return { user: user!, error: null };
}

export async function requireActiveUser() {
  const { user, error } = await requireAuth();
  if (error) return { user: null, error };
  if (user!.status !== "ACTIVE") {
    return {
      user: null,
      error: forbiddenError("Akun Anda belum aktif atau telah dinonaktifkan."),
    };
  }
  return { user: user!, error: null };
}

// ─── Utility ──────────────────────────────────────────

export function parseSearchParams(
  searchParams: URLSearchParams
): Record<string, string> {
  const params: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    params[key] = value;
  });
  return params;
}
