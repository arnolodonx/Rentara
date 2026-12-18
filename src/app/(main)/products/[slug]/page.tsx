import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatRupiah, formatDate, formatRelative, conditionLabels } from "@/lib/utils";
import { MapPin, Calendar, Shield, Star } from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { StarRating } from "@/components/ui/star-rating";
import { ProductGallery } from "@/components/products/product-gallery";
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
          id: true,
          name: true,
          avatarUrl: true,
          createdAt: true,
          status: true,
          university: { select: { name: true } },
          _count: { select: { products: true, reviewsReceived: true } },
        },
      },
      _count: { select: { bookings: true } },
    },
  });

  if (!product) return notFound();

  const [, avgRating, recentReviews, upcomingBookings, availabilityBlocks] = await Promise.all([
    prisma.product.update({
      where: { id: product.id },
      data: { viewCount: { increment: 1 } },
    }),
    prisma.review.aggregate({
      where: { targetId: product.owner.id },
      _avg: { rating: true },
      _count: true,
    }),
    prisma.review.findMany({
      where: { targetId: product.owner.id },
      include: {
        author: { select: { id: true, name: true, avatarUrl: true } },
        booking: { select: { product: { select: { title: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.booking.findMany({
      where: {
        productId: product.id,
        status: {
          in: [
            "PENDING_OWNER",
            "AWAITING_PAYMENT",
            "CONFIRMED",
            "READY_FOR_HANDOVER",
            "ON_RENTAL",
            "RETURN_PENDING",
            "DISPUTED",
          ],
        },
        endAt: { gte: new Date() },
      },
      select: { id: true, startAt: true, endAt: true },
      orderBy: { startAt: "asc" },
      take: 8,
    }),
    prisma.availabilityBlock.findMany({
      where: {
        productId: product.id,
        endAt: { gte: new Date() },
      },
      select: { id: true, startAt: true, endAt: true, reason: true },
      orderBy: { startAt: "asc" },
      take: 8,
    }),
  ]);

  return (
    <div className="container-page py-6 md:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Left: Images & Details */}
        <div className="lg:col-span-3 space-y-6">
          <ProductGallery title={product.title} images={product.images} />

          {/* Details */}
          <div>
            <span className="badge-neutral mb-2 inline-block">{product.category.name}</span>
            <h1 className="text-h1 mb-2">{product.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-caption text-text-secondary mb-4">
              <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{product.location}</span>
              <span>Kondisi: {conditionLabels[product.condition]}</span>
              <span>Dilihat {product.viewCount + 1}x</span>
            </div>
          </div>

          {/* Description */}
          <div className="card p-6">
            <h2 className="text-h4 mb-3">Deskripsi</h2>
            <p className="text-body text-text-secondary whitespace-pre-line">{product.description}</p>
          </div>

          {/* Upcoming Booked & Blocked Dates */}
          <div className="card p-6">
            <h2 className="text-h4 mb-3 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-brand-600" />
              Jadwal Tidak Tersedia
            </h2>
            {upcomingBookings.length === 0 && availabilityBlocks.length === 0 ? (
              <p className="text-sm text-text-secondary">
                Saat ini belum ada jadwal sewa atau tanggal terblokir. Produk siap dipesan.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {upcomingBookings.map((b) => (
                  <span key={b.id} className="badge-warning">
                    Disewa: {formatDate(b.startAt)} – {formatDate(b.endAt)}
                  </span>
                ))}
                {availabilityBlocks.map((block) => (
                  <span key={block.id} className="badge-neutral">
                    Diblokir: {formatDate(block.startAt)} – {formatDate(block.endAt)}
                    {block.reason ? ` (${block.reason})` : ""}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Owner Info */}
          <div className="card p-6">
            <h2 className="text-h4 mb-4">Pemilik</h2>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <UserAvatar src={product.owner.avatarUrl} name={product.owner.name} size="lg" />
                <div>
                  <p className="font-medium text-text-primary">{product.owner.name}</p>
                  {product.owner.university?.name && (
                    <p className="text-xs text-text-secondary">{product.owner.university.name}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-caption text-text-secondary mt-0.5">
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

          {/* Owner Reviews */}
          <div className="card p-6 space-y-4">
            <h2 className="text-h4">Ulasan Pemilik ({avgRating._count})</h2>
            {recentReviews.length === 0 ? (
              <p className="text-sm text-text-secondary">
                Belum ada ulasan untuk pemilik ini.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {recentReviews.map((review) => (
                  <div key={review.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <UserAvatar src={review.author.avatarUrl} name={review.author.name} size="sm" />
                        <span className="text-sm font-medium text-text-primary truncate">
                          {review.author.name}
                        </span>
                      </div>
                      <span className="text-xs text-text-tertiary shrink-0">
                        {formatRelative(review.createdAt)}
                      </span>
                    </div>
                    <StarRating rating={review.rating} size="sm" />
                    {review.comment && (
                      <p className="text-sm text-text-secondary">{review.comment}</p>
                    )}
                    <p className="text-xs text-text-tertiary">
                      Produk: {review.booking.product.title}
                    </p>
                  </div>
                ))}
              </div>
            )}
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
