import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import type { ChurnByRegionRow } from "@/lib/data/charts";
import { formatPercent } from "@/lib/format";
import { KPI_THRESHOLDS } from "@/lib/thresholds";

export interface InsightBannerProps {
  churnByRegion: ChurnByRegionRow[];
  className?: string;
}

interface InsightMessage {
  tone: StatusTone;
  badgeLabel: string;
  text: string;
}

function buildInsight(churnByRegion: ChurnByRegionRow[]): InsightMessage {
  if (churnByRegion.length === 0) {
    return {
      tone: "neutral",
      badgeLabel: "Ringkasan",
      text: "Data wilayah pada periode ini belum cukup untuk menghasilkan sorotan otomatis.",
    };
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
    const isDanger =
      topRise.churn_rate > KPI_THRESHOLDS.churnRate.warningMax ||
      topRise.delta_pp >= 3;
    return {
      tone: isDanger ? "danger" : "warning",
      badgeLabel: isDanger ? "Perlu Tindakan" : "Perhatian",
      text: `Churn ${topRise.region_name} naik ${deltaFormatted} poin menjadi ${formatPercent(topRise.churn_rate)} dibanding periode sebelumnya.`,
    };
  }

  if (topRate.churn_rate > KPI_THRESHOLDS.churnRate.warningMax) {
    return {
      tone: "danger",
      badgeLabel: "Perlu Tindakan",
      text: `${topRate.region_name} memiliki tingkat churn tertinggi sebesar ${formatPercent(topRate.churn_rate)} (di atas ambang ${KPI_THRESHOLDS.churnRate.warningMax}%).`,
    };
  }

  return {
    tone: "healthy",
    badgeLabel: "Terkendali",
    text: `Seluruh wilayah terjaga di bawah ambang bahaya churn (tertinggi ${topRate.region_name} ${formatPercent(topRate.churn_rate)}).`,
  };
}

const BANNER_STYLES: Record<StatusTone, string> = {
  danger: "border-status-danger-border bg-status-danger-bg text-ink",
  warning: "border-status-warning-border bg-status-warning-bg text-ink",
  healthy: "border-status-healthy-border bg-status-healthy-bg text-ink",
  opportunity:
    "border-status-opportunity-border bg-status-opportunity-bg text-ink",
  neutral: "border-border bg-surface text-ink",
};

const ICON_MAP = {
  danger: AlertCircle,
  warning: AlertTriangle,
  healthy: CheckCircle2,
  opportunity: CheckCircle2,
  neutral: CheckCircle2,
};

const ICON_COLOR: Record<StatusTone, string> = {
  danger: "text-status-danger",
  warning: "text-status-warning",
  healthy: "text-status-healthy",
  opportunity: "text-status-opportunity",
  neutral: "text-ink-muted",
};

export function InsightBanner({
  churnByRegion,
  className = "",
}: InsightBannerProps) {
  const insight = buildInsight(churnByRegion);
  const Icon = ICON_MAP[insight.tone];

  return (
    <div
      role="status"
      className={`col-span-12 flex flex-wrap items-center justify-between gap-3 rounded-card border px-4 py-3 shadow-card ${BANNER_STYLES[insight.tone]} ${className}`.trim()}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <Icon
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 ${ICON_COLOR[insight.tone]}`}
        />
        <p className="text-sm font-medium">{insight.text}</p>
      </div>
      <StatusBadge status={insight.tone} label={insight.badgeLabel} />
    </div>
  );
}
