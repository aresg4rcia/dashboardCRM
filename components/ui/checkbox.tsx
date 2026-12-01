"use client";

import type { InputHTMLAttributes } from "react";
import { Check } from "lucide-react";

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  checked: boolean;
}

export function Checkbox({
  checked,
  className = "",
  ...props
}: CheckboxProps) {
  return (
    <span className={`relative inline-flex h-4 w-4 shrink-0 items-center justify-center ${className}`.trim()}>
      <input
        type="checkbox"
        checked={checked}
        className="peer sr-only"
        {...props}
      />
      <span
        aria-hidden="true"
        className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ink/30 ${
          checked
            ? "border-ink bg-surface-active text-ink"
            : "border-border bg-surface-muted text-transparent hover:border-ink-3"
        }`}
      >
        <Check className="h-3 w-3 stroke-[2.5]" />
      </span>
    </span>
  );
}
