import { NextRequest } from "next/server";
import { successResponse, serverError } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const includeSuggestions =
      request.nextUrl.searchParams.get("includeSuggestions") === "1";

    const universities = await prisma.university.findMany({
      select: { id: true, name: true, domain: true },
      orderBy: { name: "asc" },
    });

    if (!includeSuggestions) {
      return successResponse(universities);
    }

    const customNames = await prisma.user.findMany({
      where: { universityName: { not: null } },
      distinct: ["universityName"],
      select: { universityName: true },
      orderBy: { universityName: "asc" },
    });

    const seen = new Set(universities.map((u) => u.name.toLowerCase()));
    const combined = [...universities];
    for (const row of customNames) {
      const name = row.universityName?.trim();
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        combined.push({ id: `custom:${name}`, name, domain: "" });
      }
    }
    combined.sort((a, b) => a.name.localeCompare(b.name, "id"));

    return successResponse(combined);
  } catch (err) {
    console.error("[GET /api/v1/universities]", err);
    return serverError();
  }
}
