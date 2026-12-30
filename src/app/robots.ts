import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/marketplace", "/products/"],
        disallow: [
          "/api/",
          "/admin/",
          "/dashboard",
          "/profile",
          "/messages",
          "/notifications",
          "/earnings",
          "/my-products",
          "/my-rentals",
          "/owner-bookings",
          "/bookings/",
          "/nearby",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
