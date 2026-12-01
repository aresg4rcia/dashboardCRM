import { Card } from "@/components/ui/card";

export function ChartsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat grafik analitik"
      className="col-span-12 order-4 grid grid-cols-12 gap-4 lg:gap-6"
    >
      <Card className="col-span-12 xl:col-span-7">
        <div className="space-y-2">
          <div className="h-3.5 w-36 animate-pulse rounded-control bg-surface-muted" />
          <div className="h-5 w-72 animate-pulse rounded-control bg-surface-muted" />
        </div>
        <div className="mt-4 h-80 w-full animate-pulse rounded-card bg-surface-muted" />
      </Card>

      <Card className="col-span-12 xl:col-span-5">
        <div className="space-y-2">
          <div className="h-3.5 w-32 animate-pulse rounded-control bg-surface-muted" />
          <div className="h-5 w-64 animate-pulse rounded-control bg-surface-muted" />
        </div>
        <div className="mt-4 h-64 w-full animate-pulse rounded-card bg-surface-muted" />
        <div className="mt-4 grid grid-cols-3 gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-8 animate-pulse rounded-control bg-surface-muted"
            />
          ))}
        </div>
      </Card>

      {Array.from({ length: 3 }).map((_, idx) => (
        <Card
          key={idx}
          className="col-span-12 md:col-span-6 xl:col-span-4"
        >
          <div className="space-y-2">
            <div className="h-3.5 w-28 animate-pulse rounded-control bg-surface-muted" />
            <div className="h-5 w-56 animate-pulse rounded-control bg-surface-muted" />
          </div>
          <div className="mt-4 h-52 w-full animate-pulse rounded-card bg-surface-muted" />
        </Card>
      ))}
    </div>
  );
}
