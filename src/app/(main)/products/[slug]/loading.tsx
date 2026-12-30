export default function ProductDetailLoading() {
  return (
    <div className="container-page py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <div className="skeleton aspect-[4/3] w-full rounded-card" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton w-20 h-20 rounded-lg shrink-0" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 space-y-4">
          <div className="skeleton h-6 w-28" />
          <div className="skeleton h-8 w-3/4" />
          <div className="skeleton h-7 w-1/3" />
          <div className="card p-5 space-y-3">
            <div className="skeleton h-10 w-full" />
            <div className="skeleton h-10 w-full" />
            <div className="skeleton h-11 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
