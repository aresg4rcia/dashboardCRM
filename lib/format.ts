/**
 * Utilitas pemformatan angka, Rupiah, dan tanggal standar id-ID.
 */

export function formatRupiahCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";

  if (abs >= 1_000_000_000) {
    const num = (abs / 1_000_000_000).toLocaleString("id-ID", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    return `${sign}Rp${num} miliar`;
  }

  if (abs >= 1_000_000) {
    const num = (abs / 1_000_000).toLocaleString("id-ID", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    return `${sign}Rp${num} jt`;
  }

  if (abs >= 1_000) {
    const num = Math.round(abs / 1_000).toLocaleString("id-ID");
    return `${sign}Rp${num} rb`;
  }

  return `${sign}Rp${Math.round(abs).toLocaleString("id-ID")}`;
}

export function formatPercent(value: number, fractionDigits = 1): string {
  return `${value.toLocaleString("id-ID", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })}%`;
}

export function formatSignedPercent(
  value: number,
  fractionDigits = 1
): string {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toLocaleString("id-ID", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })}%`;
}

export function formatSignedPoints(
  value: number,
  fractionDigits = 1
): string {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toLocaleString("id-ID", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })} poin`;
}

export function formatDateId(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
