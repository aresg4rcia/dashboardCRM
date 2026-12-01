export type PeriodPreset = "7d" | "30d" | "90d" | "ytd" | "custom";

export interface GlobalFilters {
  preset: PeriodPreset;
  from: string;
  to: string;
  region: string | null;
  branch: string | null;
  segment: string | null;
  channel: string | null;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

export const PERIOD_PRESET_LABELS: Record<PeriodPreset, string> = {
  "7d": "7 hari terakhir",
  "30d": "30 hari terakhir",
  "90d": "90 hari terakhir",
  ytd: "Tahun berjalan",
  custom: "Rentang kustom",
};

export const SEGMENT_OPTIONS = [
  { group: "Segmen RFM", values: ["Champions", "Loyal", "Potential", "At Risk", "Hibernating"] },
  { group: "Tier Pelanggan", values: ["Gold", "Silver", "Reguler"] },
] as const;

function firstParam(val: string | string[] | undefined): string | null {
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (Array.isArray(val) && val.length > 0) {
    const trimmed = val[0]?.trim() ?? "";
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

function isIsoDate(val: string | null): val is string {
  return Boolean(val && /^\d{4}-\d{2}-\d{2}$/.test(val));
}

export function toIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function computePresetDates(
  preset: Exclude<PeriodPreset, "custom">,
  now: Date = new Date()
): { from: string; to: string } {
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const from = new Date(to);

  if (preset === "7d") {
    from.setDate(from.getDate() - 6);
  } else if (preset === "30d") {
    from.setDate(from.getDate() - 29);
  } else if (preset === "90d") {
    from.setDate(from.getDate() - 89);
  } else if (preset === "ytd") {
    from.setMonth(0, 1);
  }

  return { from: toIsoDate(from), to: toIsoDate(to) };
}

/**
 * Mengubah URL searchParams menjadi GlobalFilters yang tervalidasi.
 * Catatan: memanggil new Date() jika preset bukan custom, jadi harus dipanggil
 * setelah await connection() pada Server Component.
 */
export function parseGlobalFilters(
  params: RawSearchParams,
  now: Date = new Date()
): GlobalFilters {
  const rawPreset = firstParam(params.preset);
  const preset: PeriodPreset =
    rawPreset === "7d" ||
    rawPreset === "30d" ||
    rawPreset === "90d" ||
    rawPreset === "ytd" ||
    rawPreset === "custom"
      ? rawPreset
      : "30d";

  const rawFrom = firstParam(params.from);
  const rawTo = firstParam(params.to);

  let from: string;
  let to: string;

  if (preset === "custom" && isIsoDate(rawFrom) && isIsoDate(rawTo)) {
    from = rawFrom <= rawTo ? rawFrom : rawTo;
    to = rawFrom <= rawTo ? rawTo : rawFrom;
  } else {
    const computed = computePresetDates(
      preset === "custom" ? "30d" : preset,
      now
    );
    from = computed.from;
    to = computed.to;
  }

  const region = firstParam(params.region);
  const branch = region ? firstParam(params.branch) : firstParam(params.branch);
  const segment = firstParam(params.segment);
  const channel = firstParam(params.channel);

  return {
    preset,
    from,
    to,
    region,
    branch,
    segment,
    channel,
  };
}

export function buildFilterQueryString(
  filters: Partial<GlobalFilters>
): string {
  const sp = new URLSearchParams();
  if (filters.preset && filters.preset !== "30d") {
    sp.set("preset", filters.preset);
  }
  if (filters.preset === "custom" && filters.from && filters.to) {
    sp.set("from", filters.from);
    sp.set("to", filters.to);
  }
  if (filters.region) sp.set("region", filters.region);
  if (filters.branch) sp.set("branch", filters.branch);
  if (filters.segment) sp.set("segment", filters.segment);
  if (filters.channel) sp.set("channel", filters.channel);

  const str = sp.toString();
  return str ? `?${str}` : "";
}
