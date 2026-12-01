import type { StatusTone } from "@/components/ui/status-badge";
import type { ChurnByRegionRow } from "@/lib/data/charts";
import type {
  ChannelConversionRow,
  TaskSummaryRow,
} from "@/lib/data/operational";
import { formatPercent } from "@/lib/format";
import { getConversionStatus, KPI_THRESHOLDS } from "@/lib/thresholds";

export type NotificationIconKey = "alert" | "warning" | "clock" | "trend-down";

export interface NotificationItem {
  id: string;
  tone: StatusTone;
  icon: NotificationIconKey;
  label: string;
  text: string;
  href: string;
}

interface BuildNotificationsInput {
  churnByRegion: ChurnByRegionRow[];
  taskSummary: TaskSummaryRow | null;
  channelConversion: ChannelConversionRow[];
}

/** Menyusun notifikasi hanya dari data yang sudah diambil halaman lain. */
export function buildNotifications({
  churnByRegion,
  taskSummary,
  channelConversion,
}: BuildNotificationsInput): NotificationItem[] {
  const items: NotificationItem[] = [];

  const topChurn = [...churnByRegion]
    .filter(
      (row) => row.churn_rate > KPI_THRESHOLDS.churnRate.warningMax
    )
    .sort((a, b) => b.churn_rate - a.churn_rate)[0];
  if (topChurn) {
    items.push({
      id: `churn:${topChurn.region_name}`,
      tone: "danger",
      icon: "alert",
      label: "Perlu tindakan",
      text: `Churn di ${topChurn.region_name} mencapai ${formatPercent(topChurn.churn_rate)}, di atas batas ${formatPercent(KPI_THRESHOLDS.churnRate.warningMax)}%.`,
      href: `/?region=${encodeURIComponent(topChurn.region_name)}`,
    });
  }

  if (taskSummary && taskSummary.overdue_followup > 0) {
    items.push({
      id: "tasks-overdue",
      tone: "danger",
      icon: "clock",
      label: "Perlu tindakan",
      text: `${taskSummary.overdue_followup.toLocaleString("id-ID")} tugas tindak lanjut sudah melewati tenggat.`,
      href: "/tugas?group=terlambat",
    });
  }

  if (taskSummary && taskSummary.stale_leads > 0) {
    items.push({
      id: "stale-leads",
      tone: "warning",
      icon: "warning",
      label: "Perhatian",
      text: `${taskSummary.stale_leads.toLocaleString("id-ID")} lead aktif sudah lebih dari 7 hari tanpa tindakan.`,
      href: "/pipeline?stale=1",
    });
  }

  const lowestChannel = channelConversion
    .filter((row) => row.total_leads > 0)
    .sort((a, b) => a.conversion_rate - b.conversion_rate)[0];
  if (lowestChannel) {
    const status = getConversionStatus(lowestChannel.conversion_rate);
    const isDanger = status === "danger";
    items.push({
      id: `conversion:${lowestChannel.channel_name}`,
      tone: isDanger ? "danger" : "warning",
      icon: "trend-down",
      label: isDanger ? "Perlu tindakan" : "Perhatian",
      text: `Konversi kanal ${lowestChannel.channel_name} hanya ${formatPercent(lowestChannel.conversion_rate)}, paling rendah dibanding kanal lain.`,
      href: `/operasional?channel=${encodeURIComponent(lowestChannel.channel_name)}`,
    });
  }

  return items;
}
