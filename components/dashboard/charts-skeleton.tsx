import { Card } from "@/components/ui/card";

export function ChartsSkeleton() {
  return (
    <>
      <Card
        aria-busy="true"
        aria-label="Memuat grafik pendapatan"
        className="col-span-12 order-3"
      >
        <div className="space-y-2">
          <div className="h-4 w-48 skeleton-shimmer rounded-control" />
          <div className="h-7 w-36 skeleton-shimmer rounded-control" />
        </div>
        <div className="mt-4 h-72 w-full skeleton-shimmer rounded-card" />
      </Card>

      <Card className="col-span-12 order-4 xl:col-span-7">
        <div className="h-4 w-36 skeleton-shimmer rounded-control" />
        <div className="mt-4 h-48 w-full skeleton-shimmer rounded-card" />
      </Card>

      <Card className="col-span-12 order-4 xl:col-span-5">
        <div className="h-4 w-36 skeleton-shimmer rounded-control" />
        <div className="mt-4 h-48 w-full skeleton-shimmer rounded-card" />
      </Card>

      <Card className="col-span-12 order-5 xl:col-span-7">
        <div className="h-4 w-44 skeleton-shimmer rounded-control" />
        <div className="mt-4 h-52 w-full skeleton-shimmer rounded-card" />
      </Card>

      <Card className="col-span-12 order-5 xl:col-span-5">
        <div className="h-4 w-44 skeleton-shimmer rounded-control" />
        <div className="mt-4 h-52 w-full skeleton-shimmer rounded-card" />
      </Card>

      <Card className="col-span-12 order-6 xl:col-span-8">
        <div className="h-4 w-44 skeleton-shimmer rounded-control" />
        <div className="mt-4 h-48 w-full skeleton-shimmer rounded-card" />
      </Card>
    </>
  );
}
