import { successResponse, serverError } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const universities = await prisma.university.findMany({
      select: { id: true, name: true, domain: true },
      orderBy: { name: "asc" },
    });
    return successResponse(universities);
  } catch (err) {
    console.error("[GET /api/v1/universities]", err);
    return serverError();
  }
}
