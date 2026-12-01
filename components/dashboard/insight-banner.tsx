import { Sparkles } from "lucide-react";
import type { ChurnByRegionRow } from "@/lib/data/charts";
import { formatPercent } from "@/lib/format";
import { KPI_THRESHOLDS } from "@/lib/thresholds";

export interface InsightBannerProps {
  churnByRegion: ChurnByRegionRow[];
  className?: string;
}

function buildInsightSentence(churnByRegion: ChurnByRegionRow[]): string {
  if (churnByRegion.length === 0) {
    return "Data wilayah pada periode ini belum cukup untuk menghasilkan sorotan otomatis.";
  }

  const byDelta = [...churnByRegion].sort((a, b) => b.delta_pp - a.delta_pp);
  const topRise = byDelta[0];
  const byRate = [...churnByRegion].sort((a, b) => b.churn_rate - a.churn_rate);
  const topRate = byRate[0];

  if (topRise.delta_pp >= 1) {
    const deltaFormatted = topRise.delta_pp.toLocaleString("id-ID", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    return `Churn ${topRise.region_name} naik ${deltaFormatted} poin menjadi ${formatPercent(topRise.churn_rate)} dibanding periode sebelumnya.`;
  }

  if (topRate.churn_rate > KPI_THRESHOLDS.churnRate.warningMax) {
    return `${topRate.region_name} memiliki tingkat churn tertinggi sebesar ${formatPercent(topRate.churn_rate)} (di atas ambang ${KPI_THRESHOLDS.churnRate.warningMax}%).`;
  }

  return `Seluruh wilayah terjaga di bawah ambang bahaya churn (tertinggi ${topRate.region_name} ${formatPercent(topRate.churn_rate)}).`;
}

export function InsightBanner({
  churnByRegion,
  className = "",
}: InsightBannerProps) {
  const sentence = buildInsightSentence(churnByRegion);

  return (
    <div
      role="status"
      className={`col-span-12 flex items-center gap-2 rounded-control border border-border bg-surface-muted/70 px-3 py-2 text-xs text-ink-2 ${className}`.trim()}
    >
      <Sparkles
        aria-hidden="true"
        className="h-3.5 w-3.5 shrink-0 text-ink-3"
      />
      <p className="truncate">{sentence}</p>
    </div>
  );
}
