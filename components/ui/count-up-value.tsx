"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/charts/use-reduced-motion";

interface ParsedValue {
  prefix: string;
  number: number;
  decimals: number;
  suffix: string;
}

function parseFormattedNumber(raw: string): ParsedValue | null {
  const match = raw.match(/^([^0-9-+]*)([-+]?\d+(?:\.\d{3})*(?:,\d+)?)(.*)$/);
  if (!match) return null;

  const prefix = match[1] ?? "";
  const numStr = match[2] ?? "";
  const suffix = match[3] ?? "";

  const normalized = numStr.replace(/\./g, "").replace(",", ".");
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return null;

  const commaIdx = numStr.indexOf(",");
  const decimals = commaIdx >= 0 ? numStr.length - commaIdx - 1 : 0;

  return { prefix, number: parsed, decimals, suffix };
}

function formatAnimated(
  val: number,
  decimals: number,
  prefix: string,
  suffix: string
): string {
  const formatted = val.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${prefix}${formatted}${suffix}`;
}

export function CountUpValue({ text }: { text: string }) {
  const reducedMotion = usePrefersReducedMotion();
  const parsed = parseFormattedNumber(text);
  const [display, setDisplay] = useState<string>(text);
  const animatedOnceRef = useRef(false);

  useEffect(() => {
    if (reducedMotion || !parsed || animatedOnceRef.current) {
      return;
    }

    animatedOnceRef.current = true;
    const duration = 600;
    const startTime = performance.now();
    const target = parsed.number;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const currentVal = target * eased;

      if (progress < 1) {
        setDisplay(
          formatAnimated(currentVal, parsed.decimals, parsed.prefix, parsed.suffix)
        );
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(text);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, parsed, text]);

  return <>{reducedMotion ? text : display}</>;
}
