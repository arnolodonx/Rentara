import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatRupiah, formatDate, conditionLabels } from "@/lib/utils";
import { MapPin, Calendar, Shield, Star } from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { StartChatButton } from "@/components/messages/start-chat-button";
import { BookingForm } from "./booking-form";

export default async function ProductDetailPage({ params }: { params: { slug: string } }) {
  const product = await prisma.product.findUnique({
    where: { slug: params.slug, status: "ACTIVE" },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      owner: {
        select: {
          id: true, name: true, avatarUrl: true, createdAt: true, status: true,
          _count: { select: { products: true, reviewsReceived: true } },
        },
      },
      _count: { select: { bookings: true } },
    },
  });

  if (!product) return notFound();

  // Get owner's average rating
  const avgRating = await prisma.review.aggregate({
    where: { targetId: product.owner.id },
    _avg: { rating: true },
    _count: true,
  });

  return (
    <div className="container-page py-6 md:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Left: Images & Details */}
        <div className="lg:col-span-3 space-y-6">
          {/* Image Gallery */}
          <div className="aspect-[4/3] rounded-card overflow-hidden bg-surface-tertiary">
            {product.images.length > 0 ? (
              <img
                src={product.images[0].url}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-text-tertiary">
                Belum ada foto
              </div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {product.images.map((img, i) => (
                <div key={img.id} className="w-20 h-20 rounded-lg overflow-hidden shrink-0 border border-border">
                  <img src={img.url} alt={`${product.title} ${i + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}

          {/* Details */}
          <div>
            <span className="badge-neutral mb-2 inline-block">{product.category.name}</span>
            <h1 className="text-h1 mb-2">{product.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-caption text-text-secondary mb-4">
              <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{product.location}</span>
              <span>Kondisi: {conditionLabels[product.condition]}</span>
              <span>Dilihat {product.viewCount}x</span>
            </div>
          </div>

          {/* Description */}
          <div className="card p-6">
            <h2 className="text-h4 mb-3">Deskripsi</h2>
            <p className="text-body text-text-secondary whitespace-pre-line">{product.description}</p>
          </div>

          {/* Owner Info */}
          <div className="card p-6">
            <h2 className="text-h4 mb-4">Pemilik</h2>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <UserAvatar src={product.owner.avatarUrl} name={product.owner.name} size="lg" />
                <div>
                  <p className="font-medium text-text-primary">{product.owner.name}</p>
                  <div className="flex items-center gap-3 text-caption text-text-secondary">
                    {product.owner.status === "ACTIVE" && (
                      <span className="flex items-center gap-1 text-status-success">
                        <Shield className="h-3 w-3" /> Terverifikasi
                      </span>
                    )}
                    {avgRating._count > 0 && (
                      <span className="flex items-center gap-1">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {avgRating._avg.rating?.toFixed(1)} ({avgRating._count} ulasan)
                      </span>
                    )}
                    <span>{product.owner._count.products} listing</span>
                  </div>
                </div>
              </div>
              <StartChatButton
                recipientId={product.owner.id}
                productId={product.id}
                label="Chat Pemilik"
              />
            </div>
          </div>
        </div>

        {/* Right: Booking Card */}
        <div className="lg:col-span-2">
          <div className="card p-6 sticky top-20 space-y-4">
            <div>
              <span className="text-h2 text-brand-700">{formatRupiah(product.pricePerDay)}</span>
              <span className="text-body text-text-secondary"> /hari</span>
            </div>

            {product.depositAmount > 0 && (
              <div className="flex justify-between text-caption text-text-secondary py-2 border-t border-border">
                <span>Deposit</span>
                <span className="font-medium text-text-primary">{formatRupiah(product.depositAmount)}</span>
              </div>
            )}

            <BookingForm
              productId={product.id}
              pricePerDay={product.pricePerDay}
              depositAmount={product.depositAmount}
              ownerId={product.ownerId}
            />

            <p className="text-xs text-text-tertiary text-center">
              Pembayaran di Rentara adalah simulasi dan tidak melibatkan uang sungguhan.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
