"use client";

import { Line, LineChart } from "recharts";
import { usePrefersReducedMotion } from "@/components/charts/use-reduced-motion";

export interface SparklinePoint {
  label: string;
  value: number;
}

export interface KpiSparklineProps {
  data: SparklinePoint[];
}

export function KpiSparkline({ data }: KpiSparklineProps) {
  const reducedMotion = usePrefersReducedMotion();

  if (data.length === 0) {
    return null;
  }

  return (
    <div aria-hidden="true" className="h-9 w-16 shrink-0">
      <LineChart width={64} height={36} data={data}>
        <Line
          type="monotone"
          dataKey="value"
          stroke="var(--ink-3)"
          strokeWidth={1.5}
          dot={false}
          isAnimationActive={!reducedMotion}
          animationDuration={600}
        />
      </LineChart>
    </div>
  );
}
