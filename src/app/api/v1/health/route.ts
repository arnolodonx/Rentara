import { successResponse, errorResponse } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const response = successResponse({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    const response = errorResponse("UNHEALTHY", "Database connection failed.", 503);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
}
