"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { PipelineLeadData, PipelineLeadGroup } from "@/lib/data/charts";
import { formatRupiahCompact } from "@/lib/format";

export interface PipelineLeadCardProps {
  data: PipelineLeadData;
}

const TABS = [
  { value: "stage", label: "Tahap" },
  { value: "channel", label: "Kanal" },
  { value: "region", label: "Wilayah" },
] as const;

const SEGMENT_GREYS = [
  "var(--ink)",
  "var(--ink-2)",
  "var(--accent-200)",
  "var(--accent-100)",
] as const;

export function PipelineLeadCard({ data }: PipelineLeadCardProps) {
  const [tab, setTab] = useState<"stage" | "channel" | "region">("stage");

  const items: PipelineLeadGroup[] =
    tab === "stage"
      ? data.byStage
      : tab === "channel"
        ? data.byChannel
        : data.byRegion;

  const topFour = items.slice(0, 4);
  const totalTop = topFour.reduce((acc, item) => acc + item.lead_count, 0);
  const hasData = items.some((item) => item.lead_count > 0);

  return (
    <Card
      className="flex h-full flex-col justify-between gap-4"
      title="Pipeline lead"
      infoText="Ringkasan jumlah lead dan nilai potensi berdasarkan tahap, kanal akuisisi, dan wilayah."
      showMoreAction
    >
      <SegmentedControl
        ariaLabel="Dimensi pipeline lead"
        variant="underline"
        options={TABS}
        value={tab}
        onChange={setTab}
      />

      {!hasData ? (
        <EmptyState
          title="Belum ada data lead pada periode ini"
          hint="Perluas rentang tanggal atau ubah filter di atas untuk melihat pipeline lead."
        />
      ) : (
        <>
          {/* Bar segmen tipis (4 segmen abu bertingkat) */}
          <div
            aria-hidden="true"
            className="flex h-2 w-full gap-1 overflow-hidden rounded-full bg-surface-muted"
          >
            {topFour.map((item, idx) => {
              const pct = totalTop > 0 ? (item.lead_count / totalTop) * 100 : 25;
              return (
                <div
                  key={item.name}
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(4, pct)}%`,
                    backgroundColor: SEGMENT_GREYS[idx % SEGMENT_GREYS.length],
                  }}
                />
              );
            })}
          </div>

          {/* Grid ubin 2x2 */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {topFour.map((item, idx) => (
              <div
                key={item.name}
                className="flex flex-col justify-between rounded-control border border-border bg-surface-muted p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink-2">
                    {item.name}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: SEGMENT_GREYS[idx % SEGMENT_GREYS.length],
                    }}
                  />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2 tabular-nums">
                  <span className="text-lg font-semibold text-ink">
                    {item.lead_count.toLocaleString("id-ID")}{" "}
                    <span className="text-xs font-normal text-ink-3">lead</span>
                  </span>
                  <span className="text-xs font-medium text-ink-2">
                    {formatRupiahCompact(item.total_value)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
