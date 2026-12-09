import { successResponse, errorResponse } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return successResponse({ status: "ok", database: "connected", timestamp: new Date().toISOString() });
  } catch {
    return errorResponse("UNHEALTHY", "Database connection failed.", 503);
  }
}
