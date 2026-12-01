import { Card } from "@/components/ui/card";

export function ExecutiveSkeleton() {
  return (
    <>
      <div
        aria-busy="true"
        aria-label="Memuat ringkasan KPI"
        className="col-span-12 order-2 grid grid-cols-12 gap-3"
      >
        {Array.from({ length: 4 }).map((_, idx) => (
          <Card
            key={idx}
            className="col-span-12 sm:col-span-6 xl:col-span-3 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="h-3.5 w-24 skeleton-shimmer rounded-control" />
              <div className="h-3.5 w-12 skeleton-shimmer rounded-full" />
            </div>
            <div className="flex items-end justify-between gap-2">
              <div className="space-y-1.5">
                <div className="h-7 w-28 skeleton-shimmer rounded-control" />
                <div className="h-3 w-32 skeleton-shimmer rounded-control" />
              </div>
              <div className="h-9 w-16 skeleton-shimmer rounded-control" />
            </div>
          </Card>
        ))}
      </div>

      <div className="col-span-12 order-6 xl:col-span-4">
        <Card className="flex h-full flex-col justify-between gap-4">
          <div className="h-4 w-36 skeleton-shimmer rounded-control" />
          <div className="mx-auto my-4 h-24 w-44 skeleton-shimmer rounded-card" />
          <div className="h-3.5 w-28 skeleton-shimmer rounded-control" />
        </Card>
      </div>
    </>
  );
}
