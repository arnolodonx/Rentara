import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "Rentara — Sewa Perlengkapan Mahasiswa",
    template: "%s | Rentara",
  },
  description:
    "Platform marketplace penyewaan perlengkapan antar mahasiswa. Temukan dan sewakan barang dengan mudah, aman, dan transparan.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="font-sans antialiased bg-surface text-text-primary min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
