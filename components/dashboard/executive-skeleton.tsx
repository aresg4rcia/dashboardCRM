import { Card } from "@/components/ui/card";

export function ExecutiveSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat ringkasan eksekutif"
      className="col-span-12 order-3 grid grid-cols-12 gap-4 lg:gap-6"
    >
      <div className="col-span-12 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-9 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Card key={idx} className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="h-3.5 w-24 animate-pulse rounded-control bg-surface-muted" />
              <div className="h-7 w-28 animate-pulse rounded-control bg-surface-muted" />
              <div className="flex items-center gap-2">
                <div className="h-5 w-16 animate-pulse rounded-control bg-surface-muted" />
                <div className="h-3.5 w-20 animate-pulse rounded-control bg-surface-muted" />
              </div>
            </div>
            <div className="border-t border-border pt-3">
              <div className="h-3.5 w-20 animate-pulse rounded-control bg-surface-muted" />
            </div>
          </Card>
        ))}
      </div>

      <div className="col-span-12 xl:col-span-3">
        <Card className="flex h-full flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-2">
              <div className="h-3.5 w-28 animate-pulse rounded-control bg-surface-muted" />
              <div className="h-4 w-36 animate-pulse rounded-control bg-surface-muted" />
            </div>
            <div className="h-6 w-16 animate-pulse rounded-control bg-surface-muted" />
          </div>
          <div className="mx-auto my-4 h-24 w-44 animate-pulse rounded-card bg-surface-muted" />
          <div className="flex items-center justify-between border-t border-border pt-3">
            <div className="h-3.5 w-16 animate-pulse rounded-control bg-surface-muted" />
            <div className="h-3.5 w-24 animate-pulse rounded-control bg-surface-muted" />
          </div>
        </Card>
      </div>
    </div>
  );
}
