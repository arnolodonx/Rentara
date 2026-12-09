// SVG placeholder for product images
export const runtime = "edge";

export async function GET() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <rect width="400" height="300" fill="#f1f5f9"/>
  <rect x="150" y="100" width="100" height="80" rx="8" fill="#cbd5e1"/>
  <circle cx="200" cy="90" r="20" fill="#cbd5e1"/>
  <text x="200" y="210" text-anchor="middle" font-family="system-ui" font-size="14" fill="#94a3b8">Foto Produk</text>
</svg>`;

  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" },
  });
}
