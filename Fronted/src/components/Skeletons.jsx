function ProductGridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, idx) => (
        <div
          key={idx}
          className="ui-panel animate-pulse overflow-hidden p-3"
        >
          <div className="aspect-[4/5] w-full rounded-xl bg-slate-200" />
          <div className="mt-3 space-y-2">
            <div className="h-4 w-2/3 rounded bg-slate-200" />
            <div className="h-4 w-5/6 rounded bg-slate-200" />
            <div className="h-5 w-1/2 rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, idx) => (
        <div key={idx} className="ui-panel animate-pulse p-5">
          <div className="flex items-center justify-between">
            <div className="h-5 w-40 rounded bg-slate-200" />
            <div className="h-5 w-20 rounded bg-slate-200" />
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-4 w-[7.5rem] rounded bg-slate-200" />
            <div className="h-4 w-48 rounded bg-slate-200" />
            <div className="h-4 w-36 rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ProductDetailSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[auto_1fr]">
      <div className="ui-panel animate-pulse overflow-hidden p-3">
        <div className="aspect-[4/5] w-[460px] max-w-full rounded-xl bg-slate-200" />
      </div>
      <div className="space-y-4 pt-2">
        <div className="h-8 w-2/3 rounded bg-slate-200" />
        <div className="h-4 w-1/3 rounded bg-slate-200" />
        <div className="h-8 w-1/2 rounded bg-slate-200" />
        <div className="h-20 w-full rounded bg-slate-200" />
        <div className="h-10 w-32 rounded bg-slate-200" />
      </div>
    </div>
  );
}

export { ProductGridSkeleton, OrdersSkeleton, ProductDetailSkeleton };
