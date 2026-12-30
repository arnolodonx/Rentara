import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rentara — Sewa Perlengkapan Mahasiswa",
    short_name: "Rentara",
    description:
      "Platform marketplace penyewaan perlengkapan antar mahasiswa. Mudah, aman, dan transparan.",
    start_url: "/",
    display: "standalone",
    background_color: "#f1f5f9",
    theme_color: "#0070c5",
    lang: "id",
  };
}
