import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Pelanggan",
};
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { CustomerTable } from "@/components/customers/customer-table";
import { CustomerPanel } from "@/components/customers/customer-panel";
import {
  CUSTOMER_SORT_KEYS,
  getCustomers,
  getCustomerProfile,
  type CustomerSortKey,
} from "@/lib/data/customers";
import type { RawSearchParams } from "@/lib/filters";

const PAGE_SIZE = 20;

function firstParam(value: string | string[] | undefined): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (Array.isArray(value) && value.length > 0) {
    const trimmed = value[0]?.trim() ?? "";
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

function positiveInt(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

async function CustomerTableSection({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  await connection();
  const params = await searchParams;
  const sortRaw = firstParam(params.sort);
  const sort: CustomerSortKey = CUSTOMER_SORT_KEYS.includes(
    sortRaw as CustomerSortKey,
  )
    ? (sortRaw as CustomerSortKey)
    : "customer_name";

  const result = await getCustomers({
    q: firstParam(params.q) ?? "",
    tier: firstParam(params.tier),
    segment: firstParam(params.segment),
    sort,
    asc: firstParam(params.asc) === "1",
    page: positiveInt(firstParam(params.page), 1),
    pageSize: PAGE_SIZE,
  });

  return (
    <Card className="col-span-12 order-2" padding="sm">
      <CustomerTable
        rows={result.ok ? result.data : []}
        totalCount={result.ok ? result.totalCount : 0}
        currentPage={positiveInt(firstParam(params.page), 1)}
        pageSize={PAGE_SIZE}
        currentSort={sort}
        currentAsc={firstParam(params.asc) === "1"}
        search={firstParam(params.q) ?? ""}
        tier={firstParam(params.tier)}
        segment={firstParam(params.segment)}
        error={result.ok ? undefined : result.error}
      />
    </Card>
  );
}

async function CustomerPanelSection({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  await connection();
  const params = await searchParams;
  const customerId = firstParam(params.customer);
  if (!customerId) return null;

  const result = await getCustomerProfile(customerId);
  if (!result.ok) {
    const back = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (key !== "customer" && typeof value === "string") {
        back.set(key, value);
      }
    });
    const query = back.toString();
    return (
      <Card className="col-span-12 order-3 border-status-danger-border bg-status-danger-bg">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-status-danger"
            />
            <div>
              <h2 className="text-sm font-semibold text-status-danger">
                Profil pelanggan gagal dimuat
              </h2>
              <p className="mt-1 text-xs text-ink">{result.error}</p>
              <Link
                href={query ? `/pelanggan?${query}` : "/pelanggan"}
                className="mt-2 inline-block text-xs font-semibold text-brand-accent underline"
              >
                Kembali ke daftar pelanggan
              </Link>
            </div>
          </div>
          <StatusBadge status="danger" label="Gagal Dimuat" />
        </div>
      </Card>
    );
  }

  return <CustomerPanel profile={result.data} />;
}

function TableSkeleton() {
  return (
    <Card className="col-span-12 order-2 flex flex-col gap-4" padding="sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="h-9 w-full sm:w-64 skeleton-shimmer rounded-control" />
        <div className="flex gap-2">
          <div className="h-9 w-28 skeleton-shimmer rounded-control" />
          <div className="h-9 w-28 skeleton-shimmer rounded-control" />
        </div>
      </div>
      <div className="h-4 w-56 skeleton-shimmer rounded-control" />
      <div className="space-y-2">
        <div className="h-8 w-full skeleton-shimmer rounded-control" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-10 w-full skeleton-shimmer rounded-control"
          />
        ))}
      </div>
    </Card>
  );
}

function PanelSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat profil pelanggan"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col gap-4 border-l border-border bg-surface-muted p-5"
    >
      <div className="h-5 w-48 skeleton-shimmer rounded-control" />
      <div className="h-3 w-32 skeleton-shimmer rounded-control" />
      <div className="h-20 w-full skeleton-shimmer rounded-control" />
      <div className="h-40 w-full skeleton-shimmer rounded-control" />
    </div>
  );
}

export default function PelangganPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <>
      <Suspense fallback={<TableSkeleton />}>
        <CustomerTableSection searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<PanelSkeleton />}>
        <CustomerPanelSection searchParams={searchParams} />
      </Suspense>
    </>
  );
}
