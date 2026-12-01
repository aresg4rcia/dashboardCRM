import { AlertCircle, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { TaskSummaryRow } from "@/lib/data/operational";

interface TaskSummaryCardsProps {
  data: TaskSummaryRow;
}

interface TileConfig {
  key: keyof TaskSummaryRow;
  label: string;
  description: string;
  icon: typeof Clock;
}

const TILES: TileConfig[] = [
  {
    key: "overdue_followup",
    label: "Follow-up jatuh tempo",
    description: "Tugas open melewati tenggat",
    icon: AlertCircle,
  },
  {
    key: "stale_leads",
    label: "Lead stagnan >7 hari",
    description: "Belum ada tindakan lanjutan",
    icon: AlertTriangle,
  },
  {
    key: "new_at_risk",
    label: "At Risk baru minggu ini",
    description: "Pelanggan berisiko 7 hari terakhir",
    icon: AlertTriangle,
  },
  {
    key: "done_this_week",
    label: "Tugas selesai minggu ini",
    description: "Diselesaikan 7 hari terakhir",
    icon: CheckCircle2,
  },
];

export function TaskSummaryCards({ data }: TaskSummaryCardsProps) {
  return (
    <Card className="col-span-12" padding="sm">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TILES.map(({ key, label, description, icon: Icon }) => (
          <div
            key={key}
            className="flex flex-col justify-between rounded-control border border-border bg-surface-muted p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-ink-2">{label}</p>
              <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink-3" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <p className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
                {data[key].toLocaleString("id-ID")}
              </p>
              <span className="truncate text-[11px] text-ink-3">{description}</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
