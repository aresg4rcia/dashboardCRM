import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { AlertCircle, ShieldAlert } from "lucide-react";

export const metadata: Metadata = {
  title: "Operasional",
};
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { ActiveFilterChips } from "@/components/dashboard/active-filter-chips";
import { TaskSummaryCards } from "@/components/operational/task-summary-cards";
import { LeadsManagementCard } from "@/components/operational/leads-management-card";
import { AtRiskTable } from "@/components/operational/at-risk-table";
import {
  getTaskSummary,
  getLeadFunnel,
  getChannelConversion,
  getAtRiskCustomers,
} from "@/lib/data/operational";
import {
  parseGlobalFilters,
  type RawSearchParams,
} from "@/lib/filters";

// ---------------------------------------------------------------------------
// Kartu tugas — Server Component
// ---------------------------------------------------------------------------

async function TaskSummarySection({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  await connection();
  const rawParams = await searchParams;
  const filters = parseGlobalFilters(rawParams);
  const result = await getTaskSummary(filters);

  if (!result.ok) {
    return (
      <Card className="col-span-12 border-status-danger-border bg-status-danger-bg">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-status-danger"
            />
            <div>
              <h2 className="text-sm font-semibold text-status-danger">
                Ringkasan tugas gagal dimuat
              </h2>
              <p className="mt-1 text-xs text-ink">{result.error}</p>
            </div>
          </div>
          <StatusBadge status="danger" label="Gagal Dimuat" />
        </div>
      </Card>
    );
  }

  return <TaskSummaryCards data={result.data} />;
}

// ---------------------------------------------------------------------------
// Panel pipeline — Server Component
// ---------------------------------------------------------------------------

async function PipelineSection({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  await connection();
  const rawParams = await searchParams;
  const filters = parseGlobalFilters(rawParams);

  const [funnelResult, conversionResult] = await Promise.all([
    getLeadFunnel(filters),
    getChannelConversion(filters),
  ]);

  return (
    <LeadsManagementCard
      funnel={funnelResult.ok ? funnelResult.data : []}
      channels={conversionResult.ok ? conversionResult.data : []}
      funnelError={funnelResult.ok ? undefined : funnelResult.error}
      channelError={conversionResult.ok ? undefined : conversionResult.error}
    />
  );
}

// ---------------------------------------------------------------------------
// Tabel At Risk — Server Component (melempar data ke client component)
// ---------------------------------------------------------------------------

async function AtRiskSection({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  await connection();
  const rawParams = await searchParams;
  const filters = parseGlobalFilters(rawParams);

  // Sort & paginasi dari URL
  const sortRaw = typeof rawParams.sort === "string" ? rawParams.sort : "risk_score";
  const sortKey =
    sortRaw === "revenue_12m" || sortRaw === "last_order_at"
      ? sortRaw
      : "risk_score";
  const ascRaw = typeof rawParams.asc === "string" ? rawParams.asc : "0";
  const asc = ascRaw === "1";
  const pageRaw = typeof rawParams.page === "string" ? parseInt(rawParams.page, 10) : 1;
  const page = isNaN(pageRaw) || pageRaw < 1 ? 1 : pageRaw;
  const pageSize = 20;
  const offset = (page - 1) * pageSize;

  const result = await getAtRiskCustomers(filters, {
    sort: sortKey,
    asc,
    offset,
    limit: pageSize,
  });

  if (!result.ok) {
    return (
      <Card className="col-span-12 order-4">
        <AtRiskTable
          rows={[]}
          totalCount={0}
          currentPage={1}
          pageSize={pageSize}
          currentSort={sortKey}
          currentAsc={asc}
          error={result.error}
        />
      </Card>
    );
  }

  return (
    <Card className="col-span-12 order-4">
      <div className="mb-3 flex items-center gap-2">
        <span
          aria-hidden="true"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-accent-soft text-brand-accent"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
        </span>
        <h2 className="text-sm font-semibold text-ink">
          Pelanggan Berisiko — Perlu Tindakan Segera
        </h2>
      </div>
      <AtRiskTable
        rows={result.data}
        totalCount={result.totalCount}
        currentPage={page}
        pageSize={pageSize}
        currentSort={sortKey}
        currentAsc={asc}
      />
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Skeleton fallback
// ---------------------------------------------------------------------------

function CardsSkeleton() {
  return (
    <Card padding="none" className="col-span-12">
      <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 lg:grid-cols-4 lg:divide-y-0 lg:divide-x">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="h-3.5 w-32 skeleton-shimmer rounded-control" />
              <div className="h-6 w-6 skeleton-shimmer rounded-full" />
            </div>
            <div className="h-8 w-16 skeleton-shimmer rounded-control" />
            <div className="h-3 w-40 skeleton-shimmer rounded-control" />
          </div>
        ))}
      </div>
    </Card>
  );
}

function PanelSkeleton() {
  return (
    <Card className="col-span-12 order-2 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="h-4 w-56 skeleton-shimmer rounded-control" />
        <div className="h-8 w-32 skeleton-shimmer rounded-control" />
      </div>
      <div className="space-y-3 py-2">
        {[88, 72, 54, 38, 26, 18].map((w, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <div className="h-3 w-16 skeleton-shimmer rounded-control" />
            <div
              className="h-6 skeleton-shimmer rounded-control"
              style={{ width: `${w}%` }}
            />
          </div>
        ))}
      </div>
    </Card>
  );
}

function TableSkeleton() {
  return (
    <Card className="col-span-12 order-4 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="h-4 w-60 skeleton-shimmer rounded-control" />
        <div className="h-3.5 w-28 skeleton-shimmer rounded-control" />
      </div>
      <div className="space-y-2.5">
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

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function OperasionalPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <>
      {/* Filter aktif */}
      <Suspense fallback={null}>
        <ActiveFilterChips />
      </Suspense>

      {/* Kartu ringkasan tugas */}
      <Suspense fallback={<CardsSkeleton />}>
        <TaskSummarySection searchParams={searchParams} />
      </Suspense>

      {/* Panel pipeline */}
      <Suspense fallback={<PanelSkeleton />}>
        <PipelineSection searchParams={searchParams} />
      </Suspense>

      {/* Tabel pelanggan At Risk */}
      <Suspense fallback={<TableSkeleton />}>
        <AtRiskSection searchParams={searchParams} />
      </Suspense>
    </>
  );
}
