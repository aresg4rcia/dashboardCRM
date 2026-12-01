import { AlertCircle, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { TaskSummaryRow } from "@/lib/data/operational";

interface TaskSummaryCardsProps {
  data: TaskSummaryRow;
}

interface CardConfig {
  key: keyof TaskSummaryRow;
  label: string;
  description: string;
  icon: typeof Clock;
  iconClass: string;
  cardClass: string;
  numberClass: string;
}

const CARDS: CardConfig[] = [
  {
    key: "overdue_followup",
    label: "Follow-up Jatuh Tempo",
    description: "Tugas open yang melewati tenggat",
    icon: AlertCircle,
    iconClass: "text-status-danger",
    cardClass: "border-status-danger-border bg-status-danger-bg",
    numberClass: "text-status-danger",
  },
  {
    key: "stale_leads",
    label: "Lead Stagnan >7 Hari",
    description: "Lead aktif tanpa tindakan lebih dari 7 hari",
    icon: AlertTriangle,
    iconClass: "text-status-warning",
    cardClass: "border-status-warning-border bg-status-warning-bg",
    numberClass: "text-status-warning",
  },
  {
    key: "new_at_risk",
    label: "At Risk Baru Minggu Ini",
    description: "Pelanggan berisiko yang terdeteksi 7 hari terakhir",
    icon: AlertTriangle,
    iconClass: "text-status-warning",
    cardClass: "",
    numberClass: "text-ink",
  },
  {
    key: "done_this_week",
    label: "Tugas Selesai Minggu Ini",
    description: "Tugas berstatus 'done' dalam 7 hari terakhir",
    icon: CheckCircle2,
    iconClass: "text-status-healthy",
    cardClass: "",
    numberClass: "text-ink",
  },
];

export function TaskSummaryCards({ data }: TaskSummaryCardsProps) {
  return (
    <>
      {CARDS.map(
        ({ key, label, description, icon: Icon, iconClass, cardClass, numberClass }) => (
          <Card
            key={key}
            className={`col-span-12 sm:col-span-6 lg:col-span-3 flex flex-col gap-3 ${cardClass}`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium text-ink-muted">{label}</p>
              <Icon
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 ${iconClass}`}
              />
            </div>
            <p
              className={`text-3xl font-bold tabular-nums tracking-tight ${numberClass}`}
            >
              {data[key].toLocaleString("id-ID")}
            </p>
            <p className="text-xs text-ink-muted">{description}</p>
          </Card>
        )
      )}
    </>
  );
}
