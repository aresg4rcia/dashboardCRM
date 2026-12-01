import { Suspense } from "react";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { PipelineBoard } from "@/components/pipeline/pipeline-board";
import { getPipelineData } from "@/lib/data/pipeline";
import type { RawSearchParams } from "@/lib/filters";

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

async function BoardSection({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  await connection();
  const params = await searchParams;
  const channel = firstParam(params.channel);
  const owner = firstParam(params.owner);
  const result = await getPipelineData({ channel, owner });

  if (!result.ok) {
    return (
      <Card className="col-span-12 border-status-danger-border bg-status-danger-bg">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-status-danger"
            />
            <div>
              <h2 className="text-sm font-semibold text-status-danger">
                Pipeline gagal dimuat
              </h2>
              <p className="mt-1 text-xs text-ink">{result.error}</p>
            </div>
          </div>
          <StatusBadge status="danger" label="Gagal Dimuat" />
        </div>
      </Card>
    );
  }

  return (
    <Card className="col-span-12" padding="sm">
      <PipelineBoard
        leads={result.leads}
        channels={result.channels}
        owners={result.owners}
        channel={channel}
        owner={owner}
      />
    </Card>
  );
}

function BoardSkeleton() {
  return (
    <Card className="col-span-12 flex flex-col gap-4" padding="sm">
      <div className="flex gap-2">
        <div className="h-9 w-36 animate-pulse rounded-control bg-surface-muted" />
        <div className="h-9 w-44 animate-pulse rounded-control bg-surface-muted" />
      </div>
      <div className="flex gap-3 overflow-hidden">
        {[0, 1, 2, 3, 4, 5].map((column) => (
          <div
            key={column}
            className="flex w-[260px] shrink-0 flex-col gap-2 rounded-card border border-border bg-canvas p-2.5"
          >
            <div className="h-8 w-full animate-pulse rounded-control bg-surface-muted" />
            {[0, 1, 2].map((card) => (
              <div
                key={card}
                className="h-24 w-full animate-pulse rounded-control bg-surface-muted/70"
              />
            ))}
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function PipelinePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <>
      <section className="col-span-12">
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Pipeline Penjualan
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Pantau lead di setiap tahap dan perbarui statusnya langsung dari papan.
        </p>
      </section>

      <Suspense fallback={<BoardSkeleton />}>
        <BoardSection searchParams={searchParams} />
      </Suspense>
    </>
  );
}
