"use client";

import { Line, LineChart } from "recharts";
import type { StatusTone } from "@/components/ui/status-badge";

export interface SparklinePoint {
  label: string;
  value: number;
}

export interface KpiSparklineProps {
  data: SparklinePoint[];
  status: StatusTone;
}

const STROKE_VAR_MAP: Record<StatusTone, string> = {
  danger: "var(--status-danger)",
  warning: "var(--status-warning)",
  healthy: "var(--status-healthy)",
  opportunity: "var(--status-opportunity)",
  neutral: "var(--brand-accent)",
};

export function KpiSparkline({ data, status }: KpiSparklineProps) {
  if (data.length === 0) {
    return null;
  }

  return (
    <div aria-hidden="true" className="h-10 w-19 shrink-0">
      <LineChart width={76} height={40} data={data}>
        <Line
          type="monotone"
          dataKey="value"
          stroke={STROKE_VAR_MAP[status]}
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </div>
  );
}
