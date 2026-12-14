import { SkeletonCard } from "@/components/ui/skeleton";

export default function MarketplaceLoading() {
  return (
    <div className="container-page py-6 md:py-8 space-y-6">
      <div className="space-y-2">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-4 w-80" />
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="skeleton h-10 flex-1" />
        <div className="skeleton h-10 w-44" />
      </div>
      <div className="flex gap-6">
        <div className="hidden sm:block w-56 space-y-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="skeleton h-8 w-full rounded-lg" />
          ))}
        </div>
        <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
