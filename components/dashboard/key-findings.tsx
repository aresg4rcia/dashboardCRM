import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import type {
  CacByChannelRow,
  ChurnByRegionRow,
  RfmSegmentSummaryRow,
} from "@/lib/data/charts";
import { formatPercent } from "@/lib/format";
import { KPI_THRESHOLDS } from "@/lib/thresholds";

interface KeyFindingsProps {
  churnByRegion: ChurnByRegionRow[];
  cacByChannel: CacByChannelRow[];
  rfmSegments: RfmSegmentSummaryRow[];
  className?: string;
}

interface Finding {
  key: string;
  label: string;
  tone: StatusTone;
  text: string;
  href: string;
  action: string;
}

const AT_RISK_SEGMENTS = new Set(["At Risk", "Hibernating"]);

function buildFindings(
  churnByRegion: ChurnByRegionRow[],
  cacByChannel: CacByChannelRow[],
  rfmSegments: RfmSegmentSummaryRow[]
): Finding[] {
  const findings: Finding[] = [];

  const topRegion = [...churnByRegion].sort(
    (a, b) => b.churn_rate - a.churn_rate
  )[0];
  if (topRegion) {
    findings.push({
      key: "churn",
      label:
        topRegion.churn_rate > KPI_THRESHOLDS.churnRate.warningMax
          ? "Perlu Tindakan"
          : "Perhatian",
      tone:
        topRegion.churn_rate > KPI_THRESHOLDS.churnRate.warningMax
          ? "danger"
          : "warning",
      text: `${topRegion.region_name} memiliki churn ${formatPercent(topRegion.churn_rate)}, tertinggi dibanding wilayah lain.`,
      href: `/operasional?region=${encodeURIComponent(topRegion.region_name)}`,
      action: "Lihat pelanggannya",
    });
  }

  const bestChannel = cacByChannel
    .filter((row) => row.clv_cac_ratio > 0)
    .sort((a, b) => b.clv_cac_ratio - a.clv_cac_ratio)[0];
  if (bestChannel) {
    const ratio = bestChannel.clv_cac_ratio.toLocaleString("id-ID", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    findings.push({
      key: "channel",
      label: "Peluang",
      tone: "opportunity",
      text: `Kanal ${bestChannel.channel_name} memberi nilai pelanggan ${ratio}x dari biaya akuisisi per pelanggan baru.`,
      href: `/operasional?channel=${encodeURIComponent(bestChannel.channel_name)}`,
      action: "Lihat kinerja kanal",
    });
  }

  const biggestRiskSegment = rfmSegments
    .filter((row) => AT_RISK_SEGMENTS.has(row.rfm_segment))
    .sort((a, b) => b.customer_count - a.customer_count)[0];
  if (biggestRiskSegment) {
    findings.push({
      key: "segment",
      label:
        biggestRiskSegment.rfm_segment === "Hibernating"
          ? "Perlu Tindakan"
          : "Perhatian",
      tone:
        biggestRiskSegment.rfm_segment === "Hibernating"
          ? "danger"
          : "warning",
      text: `${biggestRiskSegment.rfm_segment} adalah segmen berisiko terbesar dengan ${biggestRiskSegment.customer_count.toLocaleString("id-ID")} pelanggan.`,
      href: `/pelanggan?segment=${encodeURIComponent(biggestRiskSegment.rfm_segment)}`,
      action: "Lihat pelanggannya",
    });
  }

  if (findings.length === 0) {
    findings.push({
      key: "empty",
      label: "Ringkasan",
      tone: "neutral",
      text: "Data pada periode ini belum cukup untuk menghasilkan temuan otomatis.",
      href: "/pelanggan",
      action: "Jelajahi pelanggan",
    });
  }

  return findings;
}

export function KeyFindings({
  churnByRegion,
  cacByChannel,
  rfmSegments,
  className = "",
}: KeyFindingsProps) {
  const findings = buildFindings(churnByRegion, cacByChannel, rfmSegments);

  return (
    <Card className={`col-span-12 ${className}`.trim()}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-ink">Temuan utama</h2>
        <StatusBadge status="neutral" label="Dari data periode ini" />
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-3">
        {findings.map((finding) => (
          <div
            key={finding.key}
            className="flex flex-col rounded-control border border-border bg-surface-muted/40 p-3"
          >
            <StatusBadge status={finding.tone} label={finding.label} />
            <p className="mt-2 flex-1 text-xs leading-relaxed text-ink">
              {finding.text}
            </p>
            <Link
              href={finding.href}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-accent hover:underline"
            >
              {finding.action}
              <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-ink-muted">
        Nilai dihitung dari data yang sedang ditampilkan, sehingga ikut berubah
        saat filter diubah.
      </p>
    </Card>
  );
}
