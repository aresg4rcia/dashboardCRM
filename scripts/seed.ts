/**
 * scripts/seed.ts
 * Seed data dummy realistis untuk Dashboard CRM BI.
 *
 * Jalankan: npm run seed
 *
 * Properti:
 *   Deterministik — PRNG Mulberry32 seed tetap (20241130)
 *   Idempoten     — hapus tabel urutan leaf→root, lalu isi ulang
 *   Batch ≤ 500   — setiap INSERT dibatasi 500 baris
 *   Periode       — joined_at tersebar sampai kemarin, dengan tambahan kecil tanggal hari ini
 *                   agar cohort bulan berjalan tidak kosong
 *
 * Cerita dalam data:
 *   - Bisnis sudah berjalan: sebagian besar pelanggan bergabung sebelum 12 bulan terakhir
 *   - Pelanggan baru: 25–40 per bulan pada 12 bulan terakhir + 4 pelanggan tanggal hari ini
 *   - Setiap pelanggan baru memiliki order pertama setelah joined_at
 *   - Revenue tumbuh pelan ~20–30% dalam 12 bulan + pola musiman akhir tahun yang lembut
 *   - Churn Jawa Barat tertinggi pada 3 bulan terakhir, dibanding wilayah lain
 *   - Lead tersebar merata di 18 bulan (~50/bulan), konversi ~15–30% (Reseller tertinggi, Media Sosial terendah)
 *   - NPS nasional +20 s/d +40; Jawa Barat 3 bulan terakhir topik Pengiriman turun ke -30 s/d -50
 *   - Segmen RFM dipertahankan mendekati distribusi sebelumnya
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// ══════════════════════════════════════════════════════════════════════════════
// 1. PRNG Mulberry32 — deterministik
// ══════════════════════════════════════════════════════════════════════════════

function makePrng(initSeed: number): () => number {
  let s = initSeed >>> 0;
  return (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = makePrng(20241130);

const ri = (min: number, max: number): number =>
  Math.floor(rng() * (max - min + 1)) + min;

const rf = (min: number, max: number): number => rng() * (max - min) + min;

function pick<T>(arr: readonly T[]): T {
  return arr[ri(0, arr.length - 1)];
}

function makeUuid(): string {
  const h = (len: number) =>
    Array.from({ length: len }, () => ri(0, 15).toString(16)).join("");
  const v = (["8", "9", "a", "b"] as const)[ri(0, 3)];
  return `${h(8)}-${h(4)}-4${h(3)}-${v}${h(3)}-${h(12)}`;
}

// ══════════════════════════════════════════════════════════════════════════════
// 2. Data Indonesia
// ══════════════════════════════════════════════════════════════════════════════

const FIRST_NAMES = [
  "Andi", "Budi", "Cahya", "Dewi", "Eka", "Fajar", "Galih", "Hana",
  "Indra", "Joko", "Kartika", "Lina", "Muhamad", "Nita", "Oky", "Putri",
  "Reza", "Sari", "Toni", "Utami", "Vina", "Widi", "Yoga", "Zahra",
  "Agus", "Bagus", "Citra", "Dian", "Erna", "Fenny", "Gunawan", "Hesti",
  "Imam", "Jeni", "Krisna", "Laras", "Mira", "Nanda", "Oscar", "Puja",
  "Rizki", "Sinta", "Teguh", "Umar", "Vira", "Wahyu", "Yuni", "Zulfa",
  "Aditya", "Bagas", "Cindy", "Devi", "Erwin", "Fitri", "Gilang", "Hasna",
  "Irwan", "Julian", "Kirana", "Lutfi", "Mellisa", "Naufal", "Prima", "Rafi",
] as const;

const LAST_NAMES = [
  "Santoso", "Wijaya", "Kusuma", "Purnama", "Setiawan", "Hartono", "Nugroho",
  "Susanto", "Rahayu", "Wibowo", "Lestari", "Pratama", "Utomo", "Hidayat",
  "Siregar", "Nasution", "Panjaitan", "Lubis", "Daulay", "Ritonga",
  "Harahap", "Situmorang", "Simbolon", "Nainggolan", "Tambunan",
  "Putra", "Handoko", "Sulistyo", "Waluyo", "Prayitno", "Sudirman",
  "Sumarno", "Prasetyo", "Firmansyah", "Ramadhan", "Kurniawan",
  "Halim", "Gunadi", "Santika", "Maulana", "Azzahra", "Firdaus",
] as const;

const CITIES_BY_REGION: Record<string, readonly string[]> = {
  "Jabodetabek":         ["Jakarta Pusat", "Jakarta Selatan", "Jakarta Utara", "Jakarta Barat", "Jakarta Timur", "Bogor", "Depok", "Tangerang", "Bekasi"],
  "Jawa Barat":          ["Bandung", "Cimahi", "Cirebon", "Sukabumi", "Tasikmalaya", "Karawang", "Subang", "Purwakarta", "Garut", "Cianjur"],
  "Jawa Tengah dan DIY": ["Semarang", "Solo", "Yogyakarta", "Magelang", "Kudus", "Pekalongan", "Tegal", "Purwokerto", "Klaten", "Boyolali"],
  "Jawa Timur":          ["Surabaya", "Malang", "Sidoarjo", "Gresik", "Mojokerto", "Jember", "Kediri", "Blitar", "Banyuwangi", "Pasuruan"],
};

const EMAIL_DOMAINS = [
  "gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com",
] as const;

const TASK_NOTES = [
  "Follow-up tawaran perpanjangan kontrak",
  "Konfirmasi pengiriman pesanan terakhir",
  "Tawaran upgrade ke tier Gold",
  "Pengecekan kepuasan pasca-pembelian",
  "Diskusi kebutuhan produk baru",
  "Reminder pembayaran invoice",
  "Presentasi demo produk terbaru",
  "Konfirmasi rencana pembelian Q4",
  "Tindak lanjut laporan komplain pelanggan",
  "Pemberitahuan promo akhir tahun",
] as const;

// ══════════════════════════════════════════════════════════════════════════════
// 3. Konstanta waktu, jendela bulan kalender, dan jendela hari ini
// ══════════════════════════════════════════════════════════════════════════════

const NOW = new Date();
const TODAY_START = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate(), 0, 0, 0, 0);
const TODAY_END = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate(), 23, 59, 59, 999);
const YESTERDAY = new Date(NOW);
YESTERDAY.setDate(YESTERDAY.getDate() - 1);
YESTERDAY.setHours(23, 59, 59, 999);

/** Jam 12:00 kemarin — masih menyisakan waktu untuk order pertama pada hari yang sama. */
const LATEST_JOIN = new Date(YESTERDAY);
LATEST_JOIN.setHours(12, 0, 0, 0);

const JOIN_START = new Date(YESTERDAY);
JOIN_START.setMonth(JOIN_START.getMonth() - 36);
JOIN_START.setHours(0, 0, 0, 0);

interface MonthWindow {
  index: number; // 0 (paling lama) .. 17 (bulan penuh terakhir), 18 = hari ini
  key: string;   // YYYY-MM
  firstOfMonth: string; // YYYY-MM-01
  start: Date;
  end: Date;
}

const MONTHS: MonthWindow[] = [];
for (let i = 0; i < 18; i++) {
  const offset = i - 17;
  const start = new Date(YESTERDAY.getFullYear(), YESTERDAY.getMonth() + offset, 1, 0, 0, 0, 0);
  const rawEnd = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
  const end = rawEnd > YESTERDAY ? new Date(YESTERDAY) : rawEnd;
  const key = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`;
  MONTHS.push({
    index: i,
    key,
    firstOfMonth: `${key}-01`,
    start,
    end,
  });
}

const RECENT_MONTH_COUNT = 12;
const RECENT_FIRST_IDX = MONTHS.length - RECENT_MONTH_COUNT; // 6 → 12 bulan penuh terakhir
const OLD_RECENT_END = new Date(MONTHS[RECENT_FIRST_IDX].start.getTime() - 24 * 3600 * 1000);

/** Cohort kecil untuk hari ini agar bulan berjalan tidak kosong. */
const TODAY_KEY = `${NOW.getFullYear()}-${String(NOW.getMonth() + 1).padStart(2, "0")}`;
const EXTRA_MONTH: MonthWindow = {
  index: MONTHS.length,
  key: TODAY_KEY,
  firstOfMonth: `${TODAY_KEY}-01`,
  start: TODAY_START,
  end: TODAY_END,
};
const ALL_MONTHS: MonthWindow[] = [...MONTHS, EXTRA_MONTH];
const EXTRA_JOIN_COUNT = 4;

const START_DATE = MONTHS[0].start;
const THREE_MONTHS_AGO = MONTHS[15].start; // 3 bulan penuh terakhir: index 15, 16, 17
const SIX_MONTHS_AGO = MONTHS[12].start;

function randomDate(from: Date, to: Date): Date {
  const lo = from.getTime();
  const hi = Math.max(lo, to.getTime());
  return new Date(Math.round(lo + rng() * (hi - lo)));
}

/** Order pertama harus benar-benar setelah joined_at, bukan tepat sama. */
function randomDateAfter(from: Date, to: Date, minDelayHours = 6): Date {
  const earliest = new Date(from.getTime() + minDelayHours * 3600 * 1000);
  const latest = new Date(Math.max(earliest.getTime(), to.getTime()));
  return randomDate(earliest, latest);
}

function monthIndexOf(date: Date): number {
  const t = date.getTime();
  for (const win of ALL_MONTHS) {
    if (t >= win.start.getTime() && t <= win.end.getTime()) return win.index;
  }
  return -1;
}

function toIsoDateLocal(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Pengali musiman lembut: naik menjelang akhir tahun. */
function seasonal(monthIndex1To12: number): number {
  if (monthIndex1To12 === 12) return 1.10;
  if (monthIndex1To12 === 11) return 1.06;
  if (monthIndex1To12 === 10) return 1.03;
  return 1.0;
}

/** Tren naik pelan sepanjang jendela 18 bulan. */
function trendByMonthIdx(mIdx: number): number {
  return 1 + (mIdx / 17) * 0.55;
}

/**
 * Bentuk revenue target: +~25% dari Des 2025 (idx 6) ke Nov 2026 (idx 17),
 * yaitu 12 baris yang dikembalikan monthly_trend untuk periode laporan.
 * Dipakai untuk menormalkan jumlah order, bukan angka UI hardcode.
 */
function revenueShape(mIdx: number): number {
  const shapeIdx = Math.min(mIdx, MONTHS.length - 1);
  const monthNumber = MONTHS[shapeIdx].start.getMonth() + 1;
  return (1 + (shapeIdx / 17) * 0.55) * seasonal(monthNumber);
}

// ══════════════════════════════════════════════════════════════════════════════
// 4. Helpers Supabase & Metrik
// ══════════════════════════════════════════════════════════════════════════════

async function batchInsert<T extends Record<string, unknown>>(
  supabase: SupabaseClient,
  table: string,
  rows: T[],
  size = 500,
): Promise<void> {
  for (let i = 0; i < rows.length; i += size) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await supabase.from(table).insert(rows.slice(i, i + size) as any);
    if (error) throw new Error(`batchInsert '${table}' (batch ${i / size + 1}): ${error.message}`);
  }
}

async function clearTable(supabase: SupabaseClient, table: string): Promise<void> {
  const { error } = await supabase.from(table).delete().not("id", "is", null);
  if (error) throw new Error(`clearTable '${table}': ${error.message}`);
}

function calcNps(scores: number[]): number {
  if (!scores.length) return 0;
  const promoters = scores.filter((s) => s >= 9).length;
  const detractors = scores.filter((s) => s <= 6).length;
  return Math.round(((promoters - detractors) / scores.length) * 100);
}

function formatRpM(val: number): string {
  if (val >= 1_000_000_000) {
    return `Rp${(val / 1_000_000_000).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} M`;
  }
  return `Rp${(val / 1_000_000).toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} jt`;
}

// ══════════════════════════════════════════════════════════════════════════════
// 5. Main
// ══════════════════════════════════════════════════════════════════════════════

async function main(): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error("GAGAL: NEXT_PUBLIC_SUPABASE_URL atau SUPABASE_SECRET_KEY belum diset di .env.local");
    process.exitCode = 1;
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // ── Ambil lookup ───────────────────────────────────────────────────────────
  console.log("▶  Mengambil data lookup…");
  const { data: regions, error: rErr } = await supabase.from("regions").select("id, name").order("id");
  const { data: channels, error: cErr } = await supabase.from("channels").select("id, name").order("id");
  if (rErr || !regions?.length) throw new Error("Gagal ambil regions: " + rErr?.message);
  if (cErr || !channels?.length) throw new Error("Gagal ambil channels: " + cErr?.message);

  type RegionRow = { id: number; name: string };
  type ChannelRow = { id: number; name: string };
  const regionList = regions as RegionRow[];
  const channelList = channels as ChannelRow[];

  const regionByName = Object.fromEntries(regionList.map((r) => [r.name, r.id]));
  const channelByName = Object.fromEntries(channelList.map((c) => [c.name, c.id]));

  const CH_TOKO = channelByName["Toko"];
  const CH_ECOMMERCE = channelByName["E-commerce"];
  const CH_RESELLER = channelByName["Reseller"];
  const CH_SOSMED = channelByName["Media Sosial"];
  const channelIds = [CH_TOKO, CH_ECOMMERCE, CH_RESELLER, CH_SOSMED] as const;
  const JABAR_ID = regionByName["Jawa Barat"];

  // ── Hapus data lama (leaf → root) ──────────────────────────────────────────
  console.log("▶  Menghapus data lama…");
  const CLEAR_ORDER = [
    "crm_tasks", "nps_responses", "marketing_spend",
    "leads", "orders", "customers", "sales_owners", "branches",
  ] as const;
  for (const t of CLEAR_ORDER) {
    await clearTable(supabase, t);
    console.log(`   ✓ ${t}`);
  }

  // ── Branches ───────────────────────────────────────────────────────────────
  console.log("▶  Membuat branches…");
  type BranchLocal = {
    id: string; region_id: number; name: string;
    city: string; region_name: string;
  };

  const branches: BranchLocal[] = [
    { region_id: regionByName["Jabodetabek"],         region_name: "Jabodetabek",         name: "Cabang Jakarta Pusat", city: "Jakarta Pusat" },
    { region_id: regionByName["Jabodetabek"],         region_name: "Jabodetabek",         name: "Cabang Bekasi",        city: "Bekasi"        },
    { region_id: regionByName["Jawa Barat"],          region_name: "Jawa Barat",          name: "Cabang Bandung",       city: "Bandung"       },
    { region_id: regionByName["Jawa Barat"],          region_name: "Jawa Barat",          name: "Cabang Cirebon",       city: "Cirebon"       },
    { region_id: regionByName["Jawa Tengah dan DIY"], region_name: "Jawa Tengah dan DIY", name: "Cabang Semarang",      city: "Semarang"      },
    { region_id: regionByName["Jawa Tengah dan DIY"], region_name: "Jawa Tengah dan DIY", name: "Cabang Yogyakarta",    city: "Yogyakarta"    },
    { region_id: regionByName["Jawa Timur"],          region_name: "Jawa Timur",          name: "Cabang Surabaya",      city: "Surabaya"      },
    { region_id: regionByName["Jawa Timur"],          region_name: "Jawa Timur",          name: "Cabang Malang",        city: "Malang"        },
  ].map((b) => ({ ...b, id: makeUuid() }));

  await batchInsert(
    supabase,
    "branches",
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    branches.map(({ region_name: _, ...row }) => row),
  );

  const branchByRegion: Record<number, string[]> = {};
  const branchRegionName: Record<string, string> = {};
  for (const b of branches) {
    (branchByRegion[b.region_id] ??= []).push(b.id);
    branchRegionName[b.id] = b.region_name;
  }

  // ── Sales Owners ───────────────────────────────────────────────────────────
  console.log("▶  Membuat sales_owners…");
  type OwnerLocal = { id: string; name: string; branch_id: string };
  const owners: OwnerLocal[] = [];
  for (const b of branches) {
    for (let i = 0; i < ri(3, 4); i++) {
      owners.push({
        id: makeUuid(),
        name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
        branch_id: b.id,
      });
    }
  }
  await batchInsert(supabase, "sales_owners", owners);

  const ownerByBranch: Record<string, string[]> = {};
  for (const o of owners) (ownerByBranch[o.branch_id] ??= []).push(o.id);
  const allOwnerIds = owners.map((o) => o.id);

  // ── Customers (1.500 + cohort kecil hari ini) ──────────────────────────────
  console.log(`▶  Membuat customers (${1500 + EXTRA_JOIN_COUNT})…`);

  const REGION_WEIGHTS = [
    { id: regionByName["Jabodetabek"],         w: 0.34 },
    { id: regionByName["Jawa Barat"],          w: 0.26 },
    { id: regionByName["Jawa Tengah dan DIY"], w: 0.20 },
    { id: regionByName["Jawa Timur"],          w: 0.20 },
  ];
  function pickRegionId(): number {
    const r = rng();
    let cum = 0;
    for (const rw of REGION_WEIGHTS) { cum += rw.w; if (r < cum) return rw.id; }
    return REGION_WEIGHTS[REGION_WEIGHTS.length - 1].id;
  }

  const ACQ_WEIGHTS = [
    { id: CH_TOKO,      w: 0.34 },
    { id: CH_ECOMMERCE, w: 0.32 },
    { id: CH_RESELLER,  w: 0.24 },
    { id: CH_SOSMED,    w: 0.10 },
  ];
  function pickAcqChannel(): number {
    const r = rng();
    let cum = 0;
    for (const aw of ACQ_WEIGHTS) { cum += aw.w; if (r < cum) return aw.id; }
    return ACQ_WEIGHTS[ACQ_WEIGHTS.length - 1].id;
  }

  // 25–40 pelanggan baru per bulan pada 12 bulan penuh terakhir.
  const recentJoinCounts = Array.from({ length: RECENT_MONTH_COUNT }, () => ri(25, 40));
  const recentSlots: number[] = [];
  recentJoinCounts.forEach((count, k) => {
    for (let n = 0; n < count; n++) recentSlots.push(RECENT_FIRST_IDX + k);
  });
  for (let i = recentSlots.length - 1; i > 0; i--) {
    const j = ri(0, i);
    [recentSlots[i], recentSlots[j]] = [recentSlots[j], recentSlots[i]];
  }
  const recentCustomerIds = new Set<string>();

  type Archetype = "champion" | "loyal" | "potential" | "at_risk" | "hibernating";

  /**
   * Pelanggan baru memakai bobot berbeda menurut usia cohort agar segmen RFM
   * tetap mendekati distribusi lama: cohort sangat baru tidak mungkin At Risk
   * atau Hibernating, jadi kelebihannya diambil dari cohort 7–12 bulan lalu.
   */
  function pickRecentArchetype(mIdx: number): Archetype {
    const r = rng();
    if (mIdx <= 12) {
      if (r < 0.06) return "champion";
      if (r < 0.24) return "loyal";
      if (r < 0.34) return "potential";
      if (r < 0.50) return "at_risk";
      return "hibernating";
    }
    if (mIdx <= 14) {
      if (r < 0.09) return "champion";
      if (r < 0.37) return "loyal";
      if (r < 0.54) return "potential";
      return "at_risk";
    }
    if (r < 0.15) return "champion";
    if (r < 0.60) return "loyal";
    return "potential";
  }

  function clampChurnIdx(chosen: number, joinIdx: number): number | null {
    if (joinIdx > 16) return null; // baru bergabung di bulan berjalan → harus tetap aktif
    return Math.max(chosen, joinIdx);
  }

  interface CustomerProfile {
    id: string;
    region_id: number;
    region_name: string;
    branch_id: string;
    acquisition_channel_id: number;
    tier: "Reguler" | "Silver" | "Gold";
    archetype: Archetype;
    joined_at: Date;
    isRecent: boolean;
    joinMonthIdx: number; // -1 = bergabung sebelum jendela 18 bulan
    activeFromIdx: number; // bulan pertama dengan order berulang
    churnMonthIdx: number | null; // bulan terakhir aktif sebelum berhenti (jika churn)
  }

  const customerProfiles: CustomerProfile[] = [];
  const customerRows: Record<string, unknown>[] = [];

  for (let i = 0; i < 1500; i++) {
    const region_id = pickRegionId();
    const rEntry = regionList.find((r) => r.id === region_id)!;
    const branch_id = pick(branchByRegion[region_id]);
    const acqChannel = pickAcqChannel();

    const isRecent = i < recentSlots.length;
    const joinMonthIdx = isRecent ? recentSlots[i] : -1;

    // Distribusi lama untuk pelanggan lama; bobot khusus untuk cohort baru.
    const rArch = rng();
    let archetype: Archetype;
    if (isRecent) {
      archetype = pickRecentArchetype(joinMonthIdx);
    } else if (rArch < 0.10) {
      archetype = "champion";
    } else if (rArch < 0.40) {
      archetype = "loyal";
    } else if (rArch < 0.60) {
      archetype = "potential";
    } else if (rArch < 0.75) {
      archetype = "at_risk";
    } else {
      archetype = "hibernating";
    }

    // Jawa Barat E-commerce lebih banyak masuk at_risk, tetapi tidak memaksa
    // cohort yang baru bergabung di 3 bulan terakhir untuk langsung churn.
    if (
      region_id === JABAR_ID &&
      acqChannel === CH_ECOMMERCE &&
      archetype === "loyal" &&
      joinMonthIdx <= 14 &&
      rng() < 0.22
    ) {
      archetype = "at_risk";
    }

    const tier: "Reguler" | "Silver" | "Gold" =
      archetype === "champion"
        ? (rng() < 0.80 ? "Gold" : "Silver")
        : archetype === "at_risk" && region_id === JABAR_ID
          ? (rng() < 0.45 ? "Gold" : rng() < 0.75 ? "Silver" : "Reguler")
          : (rng() < 0.10 ? "Gold" : rng() < 0.35 ? "Silver" : "Reguler");

    let joined_at: Date;
    let activeFromIdx = 0;

    if (isRecent) {
      const win = MONTHS[joinMonthIdx];
      const joinEnd =
        joinMonthIdx === MONTHS.length - 1
          ? new Date(LATEST_JOIN)
          : new Date(win.end.getTime() - 12 * 3600 * 1000);
      joined_at = randomDate(win.start, joinEnd);
      activeFromIdx = joinMonthIdx;
    } else if (archetype === "hibernating") {
      joined_at = randomDate(JOIN_START, new Date(START_DATE.getTime() - 60 * 24 * 3600 * 1000));
      activeFromIdx = 0;
    } else if (archetype === "potential") {
      // Tetap berhenti di masa lalu, tetapi order rendahnya dibuat di 5 bulan terakhir.
      joined_at = randomDate(MONTHS[0].start, OLD_RECENT_END);
      activeFromIdx = 13;
    } else if (archetype === "champion" || archetype === "at_risk") {
      const preStartRatio = rng() < 0.85;
      joined_at = preStartRatio
        ? randomDate(JOIN_START, new Date(START_DATE.getTime() - 24 * 3600 * 1000))
        // Bagian non-preStart tetap sebelum jendela 12 bulan agar jumlah
        // pelanggan baru per bulan hanya berisi cohort yang memang disiapkan.
        : randomDate(START_DATE, OLD_RECENT_END);
      activeFromIdx = 0;
    } else {
      const preStartRatio = rng() < 0.80;
      joined_at = preStartRatio
        ? randomDate(JOIN_START, new Date(START_DATE.getTime() - 24 * 3600 * 1000))
        : randomDate(START_DATE, OLD_RECENT_END);
      activeFromIdx = 0;
    }

    /**
     * Bulan terakhir aktif sebelum churn.
     * Jawa Barat: mayoritas berhenti di Agustus (idx 14) agar churn 3 bulan
     * terakhir tertinggi, sebagian di September/Oktober untuk churn bulanan.
     * Wilayah lain: lebih banyak bertahan sampai September/Oktober.
     */
    let churnMonthIdx: number | null = null;
    if (archetype === "at_risk") {
      const r = rng();
      const chosen =
        region_id === JABAR_ID
          ? r < 0.60 ? 14 : r < 0.80 ? 15 : 16
          : r < 0.80 ? pick([11, 12, 13, 14]) : pick([15, 16]);
      churnMonthIdx = clampChurnIdx(chosen, joinMonthIdx);
    } else if (archetype === "loyal" && region_id === JABAR_ID && rng() < 0.35) {
      // Dorongan tambahan agar churn bulanan Jawa Barat juga menang di 3 bulan terakhir.
      const r = rng();
      const chosen = r < 0.45 ? 14 : r < 0.75 ? 15 : 16;
      churnMonthIdx = clampChurnIdx(chosen, joinMonthIdx);
    }

    const firstName = pick(FIRST_NAMES);
    const lastName = pick(LAST_NAMES);
    const id = makeUuid();
    if (isRecent) recentCustomerIds.add(id);

    customerProfiles.push({
      id,
      region_id,
      region_name: rEntry.name,
      branch_id,
      acquisition_channel_id: acqChannel,
      tier,
      archetype,
      joined_at,
      isRecent,
      joinMonthIdx,
      activeFromIdx,
      churnMonthIdx,
    });

    customerRows.push({
      id,
      name: `${firstName} ${lastName}`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${ri(1, 999)}@${pick(EMAIL_DOMAINS)}`,
      phone: `08${ri(100000000, 999999999)}`,
      city: pick(CITIES_BY_REGION[rEntry.name]),
      branch_id,
      acquisition_channel_id: acqChannel,
      tier,
      joined_at: joined_at.toISOString(),
    });
  }

  // Cohort kecil tanggal hari ini: cukup untuk mengisi bulan berjalan, tidak
  // mengubah pola 12 bulan penuh di atas.
  const extraSpecs = [
    { channel: CH_TOKO, regionName: "Jabodetabek", archetype: "loyal" as Archetype },
    { channel: CH_ECOMMERCE, regionName: "Jawa Barat", archetype: "champion" as Archetype },
    { channel: CH_RESELLER, regionName: "Jawa Timur", archetype: "loyal" as Archetype },
    { channel: CH_SOSMED, regionName: "Jawa Tengah dan DIY", archetype: "potential" as Archetype },
  ];
  for (const spec of extraSpecs) {
    const region_id = regionByName[spec.regionName];
    const rEntry = regionList.find((r) => r.id === region_id)!;
    const id = makeUuid();
    const branch_id = pick(branchByRegion[region_id]);
    const firstName = pick(FIRST_NAMES);
    const lastName = pick(LAST_NAMES);
    const tier: "Reguler" | "Silver" | "Gold" =
      spec.archetype === "champion" ? "Gold" : spec.archetype === "loyal" ? "Silver" : "Reguler";
    const joined_at = new Date(
      NOW.getFullYear(), NOW.getMonth(), NOW.getDate(), ri(1, 7), ri(0, 59), 0, 0,
    );

    recentCustomerIds.add(id);
    customerProfiles.push({
      id,
      region_id,
      region_name: rEntry.name,
      branch_id,
      acquisition_channel_id: spec.channel,
      tier,
      archetype: spec.archetype,
      joined_at,
      isRecent: true,
      joinMonthIdx: EXTRA_MONTH.index,
      activeFromIdx: EXTRA_MONTH.index,
      churnMonthIdx: null,
    });
    customerRows.push({
      id,
      name: `${firstName} ${lastName}`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${ri(1, 999)}@${pick(EMAIL_DOMAINS)}`,
      phone: `08${ri(100000000, 999999999)}`,
      city: pick(CITIES_BY_REGION[rEntry.name]),
      branch_id,
      acquisition_channel_id: spec.channel,
      tier,
      joined_at: joined_at.toISOString(),
    });
  }

  await batchInsert(supabase, "customers", customerRows);

  // ── Orders (18 bulan penuh + cohort kecil hari ini) ────────────────────────
  console.log("▶  Membuat orders…");

  type OrderRow = {
    customer_id: string;
    branch_id: string;
    channel_id: number;
    ordered_at: string;
    total_amount: number;
    margin_amount: number;
  };
  const orderRows: OrderRow[] = [];

  function pushOrder(p: CustomerProfile, oDate: Date, baseTicket: number, marginPct: number): void {
    const total = Math.round(baseTicket * seasonal(oDate.getMonth() + 1) * rf(0.85, 1.15));
    orderRows.push({
      customer_id: p.id,
      branch_id: p.branch_id,
      channel_id: rng() < 0.75 ? p.acquisition_channel_id : pick(channelIds),
      ordered_at: oDate.toISOString(),
      total_amount: total,
      margin_amount: Math.min(Math.round(total * marginPct), total),
    });
  }

  for (const p of customerProfiles) {
    if (p.joinMonthIdx === EXTRA_MONTH.index) continue; // dibuat setelah loop utama

    const marginPct = rf(0.20, 0.34);
    const baseTicket =
      p.archetype === "champion"
        ? rf(3_000_000, 7_500_000)
        : p.tier === "Gold"
          ? rf(1_800_000, 4_200_000)
          : p.tier === "Silver"
            ? rf(800_000, 2_000_000)
            : rf(350_000, 1_100_000);

    if (p.archetype === "hibernating") {
      if (p.isRecent) {
        // Pelanggan baru Hibernating: 1–2 order di bulan awal bergabung, lalu diam.
        const win = MONTHS[p.joinMonthIdx];
        const numOrders = ri(1, 2);
        for (let k = 0; k < numOrders; k++) {
          const oDate = randomDateAfter(p.joined_at, win.end, 6);
          pushOrder(p, oDate, baseTicket, marginPct);
        }
      } else {
        // Order sebelum jendela 18 bulan agar tidak mengganggu churn bulanan.
        const numOrders = ri(1, 2);
        for (let k = 0; k < numOrders; k++) {
          const oDate = randomDateAfter(
            p.joined_at,
            new Date(START_DATE.getTime() - 24 * 3600 * 1000),
            6,
          );
          pushOrder(p, oDate, baseTicket, marginPct);
        }
      }
      continue;
    }

    for (let mIdx = p.activeFromIdx; mIdx < 18; mIdx++) {
      const mWin = MONTHS[mIdx];
      if (mWin.end < p.joined_at) continue;
      if (p.churnMonthIdx !== null && mIdx > p.churnMonthIdx) continue;

      const oStart = p.joined_at > mWin.start ? p.joined_at : mWin.start;

      // Peluang skip 3.2% pada loyal/potential agar baseline churn tetap ada.
      if (
        (p.archetype === "loyal" || p.archetype === "potential") &&
        mIdx < 17 &&
        !(p.isRecent && mIdx === p.joinMonthIdx) &&
        rng() < 0.032
      ) {
        continue;
      }

      let countInMonth = 1;
      if (p.archetype === "champion") {
        countInMonth = ri(4, 6);
      } else if (p.archetype === "loyal") {
        countInMonth = ri(2, 3);
      } else if (p.archetype === "at_risk") {
        countInMonth = 2;
      }

      for (let k = 0; k < countInMonth; k++) {
        let oDate: Date;
        if (p.archetype === "champion" && mIdx === 17 && k === 0) {
          const recentFrom = new Date(YESTERDAY.getTime() - 4 * 24 * 3600 * 1000);
          oDate = randomDateAfter(recentFrom > oStart ? recentFrom : oStart, mWin.end, 6);
        } else if (p.archetype === "loyal" && mIdx === 17 && k === 0) {
          const recentFrom = new Date(YESTERDAY.getTime() - 12 * 24 * 3600 * 1000);
          oDate = randomDateAfter(recentFrom > oStart ? recentFrom : oStart, mWin.end, 6);
        } else if (p.archetype === "potential" && mIdx === 17) {
          const pEnd = new Date(YESTERDAY.getTime() - 13 * 24 * 3600 * 1000);
          oDate = randomDateAfter(oStart, pEnd > oStart ? pEnd : mWin.end, 6);
        } else if (k === 0) {
          // Order pertama pelanggan mana pun selalu setelah joined_at.
          oDate = randomDateAfter(oStart, mWin.end, 6);
        } else {
          oDate = randomDate(oStart, mWin.end);
        }
        pushOrder(p, oDate, baseTicket, marginPct);
      }
    }
  }

  // Cohort hari ini: 1–3 order pada tanggal yang sama dengan joined_at.
  const extraOrderStart = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate(), 10, 0, 0, 0);
  const extraOrderEnd = new Date(Math.max(extraOrderStart.getTime() + 3600_000, NOW.getTime()));
  for (const p of customerProfiles) {
    if (p.joinMonthIdx !== EXTRA_MONTH.index) continue;
    const marginPct = rf(0.20, 0.34);
    const baseTicket =
      p.archetype === "champion" ? rf(3_000_000, 7_500_000) :
      p.tier === "Silver" ? rf(800_000, 2_000_000) : rf(350_000, 1_100_000);
    const count = p.archetype === "champion" ? ri(2, 3) : 1;
    const earliest = new Date(Math.max(extraOrderStart.getTime(), p.joined_at.getTime() + 3600_000));
    for (let k = 0; k < count; k++) {
      const oDate = randomDate(earliest, extraOrderEnd);
      pushOrder(p, oDate, baseTicket, marginPct);
    }
  }

  // Normalkan revenue agar kenaikan 12 bulan berada di kisaran 20–30%.
  const rawRevenue = new Array<number>(ALL_MONTHS.length).fill(0);
  for (const o of orderRows) {
    const idx = monthIndexOf(new Date(o.ordered_at));
    if (idx >= 0) rawRevenue[idx] += o.total_amount;
  }
  const referenceIdx = 5;
  const baseRevenue = rawRevenue[referenceIdx] / revenueShape(referenceIdx);
  const scale = rawRevenue.map((raw, idx) => (raw > 0 ? (baseRevenue * revenueShape(idx)) / raw : 1));
  scale[EXTRA_MONTH.index] = scale[MONTHS.length - 1] || 1; // jangan skalakan cohort 1 hari secara ekstrem
  for (const o of orderRows) {
    const idx = monthIndexOf(new Date(o.ordered_at));
    const factor = idx >= 0 ? scale[idx] : 1;
    o.total_amount = Math.round(o.total_amount * factor);
    o.margin_amount = Math.min(o.total_amount, Math.round(o.margin_amount * factor));
  }

  // Validasi: setiap pelanggan baru harus punya order pertama setelah joined_at.
  const firstOrderByCustomer = new Map<string, number>();
  for (const o of orderRows) {
    const t = new Date(o.ordered_at).getTime();
    const prev = firstOrderByCustomer.get(o.customer_id);
    if (prev === undefined || t < prev) firstOrderByCustomer.set(o.customer_id, t);
  }
  for (const id of recentCustomerIds) {
    const p = customerProfiles.find((c) => c.id === id)!;
    const first = firstOrderByCustomer.get(id);
    if (first === undefined || first <= p.joined_at.getTime()) {
      throw new Error(`Order pertama tidak ditemukan setelah joined_at untuk pelanggan ${id}`);
    }
  }

  for (let i = orderRows.length - 1; i > 0; i--) {
    const j = ri(0, i);
    [orderRows[i], orderRows[j]] = [orderRows[j], orderRows[i]];
  }

  console.log(`   Jumlah order: ${orderRows.length.toLocaleString("id-ID")}`);
  await batchInsert(supabase, "orders", orderRows);

  // ── Leads (~900 tersebar merata 50/bulan di 18 bulan) ───────────────────────
  console.log("▶  Membuat leads (900, 50/bulan)…");

  const WON_PROB: Record<number, number> = {
    [CH_RESELLER]:  0.29, // tertinggi
    [CH_TOKO]:      0.23,
    [CH_ECOMMERCE]: 0.20,
    [CH_SOSMED]:    0.15, // terendah
  };

  function pickLeadStage(cid: number): string {
    const r = rng();
    const w = WON_PROB[cid] ?? 0.21;
    if (r < w)        return "Won";
    if (r < w + 0.18) return "Lost";
    if (r < w + 0.34) return "Negotiation";
    if (r < w + 0.52) return "Proposal";
    if (r < w + 0.72) return "Qualified";
    return "Lead";
  }

  const leadRows: {
    owner_id: string;
    channel_id: number;
    stage: string;
    value: number;
    created_at: string;
    closed_at: string | null;
  }[] = [];

  for (const mWin of MONTHS) {
    for (let k = 0; k < 50; k++) {
      const cid = pick(channelIds);
      const stage = pickLeadStage(cid);
      const created = randomDate(mWin.start, mWin.end);
      const isClosed = stage === "Won" || stage === "Lost";
      const rawClosed = new Date(created.getTime() + ri(3, 45) * 24 * 3600 * 1000);
      const closed_at = isClosed
        ? (rawClosed > YESTERDAY ? YESTERDAY : rawClosed).toISOString()
        : null;

      leadRows.push({
        owner_id: pick(allOwnerIds),
        channel_id: cid,
        stage,
        value: Math.round(rf(2_000_000, 35_000_000)),
        created_at: created.toISOString(),
        closed_at,
      });
    }
  }
  await batchInsert(supabase, "leads", leadRows);

  // ── NPS Responses (~900 tersebar 50/bulan) ─────────────────────────────────
  console.log("▶  Membuat nps_responses (900)…");

  const TOPICS = ["Pengiriman", "Produk", "Layanan", "Harga"] as const;
  type NpsLocal = {
    customer_id: string;
    branch_id: string;
    responded_at: string;
    score: number;
    topic: string;
  };
  const npsLocal: NpsLocal[] = [];

  for (const mWin of MONTHS) {
    for (let k = 0; k < 50; k++) {
      const p = pick(customerProfiles);
      const responded_at = randomDate(mWin.start, mWin.end);
      const topic = pick(TOPICS);
      const isJabar = p.region_id === JABAR_ID;
      const isLast3M = mWin.index >= 15;
      const isPengiriman = topic === "Pengiriman";

      let score: number;
      if (isJabar && isLast3M && isPengiriman) {
        // Target -30 s/d -50, tidak semua detractor: ~58% detractor, ~29% pasif, ~13% promoter → ~ -45
        const r2 = rng();
        if (r2 < 0.58) score = ri(0, 6);
        else if (r2 < 0.87) score = ri(7, 8);
        else score = ri(9, 10);
      } else if (isJabar && isLast3M && !isPengiriman) {
        // Topik lain di Jawa Barat 3 bln terakhir sedikit melemah (~ +10)
        const r2 = rng();
        if (r2 < 0.36) score = ri(9, 10);
        else if (r2 < 0.74) score = ri(7, 8);
        else score = ri(0, 6);
      } else {
        // Wilayah lain & Jawa Barat sebelumnya: ~49% promoter, ~32% pasif, ~19% detractor → ~ +30
        const r2 = rng();
        if (r2 < 0.49) score = ri(9, 10);
        else if (r2 < 0.81) score = ri(7, 8);
        else score = ri(0, 6);
      }

      npsLocal.push({
        customer_id: p.id,
        branch_id: p.branch_id,
        responded_at: responded_at.toISOString(),
        score,
        topic,
      });
    }
  }

  // Tambahan 36 sampel Jawa Barat Pengiriman 3 bln terakhir agar sinyal chart kuat
  const jabarProfiles = customerProfiles.filter((p) => p.region_id === JABAR_ID);
  for (let i = 0; i < 36; i++) {
    const p = pick(jabarProfiles);
    const r2 = rng();
    const forcedScore = r2 < 0.58 ? ri(0, 6) : r2 < 0.87 ? ri(7, 8) : ri(9, 10);
    npsLocal.push({
      customer_id: p.id,
      branch_id: p.branch_id,
      responded_at: randomDate(THREE_MONTHS_AGO, YESTERDAY).toISOString(),
      score: forcedScore,
      topic: "Pengiriman",
    });
  }
  await batchInsert(supabase, "nps_responses", npsLocal);

  // ── Marketing Spend (18 bulan × 4 kanal) ───────────────────────────────────
  console.log("▶  Membuat marketing_spend (72 baris)…");

  const BASE_SPEND: Record<string, [number, number]> = {
    "Toko":         [4_000_000,  8_000_000],
    "E-commerce":   [8_000_000, 14_000_000],
    "Reseller":     [3_500_000,  6_500_000],
    "Media Sosial": [12_000_000, 20_000_000],
  };

  const spendRows: Record<string, unknown>[] = [];
  for (const mWin of MONTHS) {
    const smul = seasonal(mWin.start.getMonth() + 1);
    const tmul = trendByMonthIdx(mWin.index);
    for (const ch of channelList) {
      const [lo, hi] = BASE_SPEND[ch.name] ?? [3_000_000, 10_000_000];
      spendRows.push({
        month: mWin.firstOfMonth,
        channel_id: ch.id,
        amount: Math.round(rf(lo, hi) * smul * tmul),
      });
    }
  }
  await batchInsert(supabase, "marketing_spend", spendRows);

  // ── CRM Tasks (45) ─────────────────────────────────────────────────────────
  console.log("▶  Membuat crm_tasks (45)…");

  const TASK_TYPES = ["Telepon", "WhatsApp", "Email"] as const;
  const taskRows: Record<string, unknown>[] = [];
  for (let i = 0; i < 45; i++) {
    const p = pick(customerProfiles);
    const brOwners = ownerByBranch[p.branch_id] ?? allOwnerIds;
    const created_at = randomDate(SIX_MONTHS_AGO, YESTERDAY);
    const due_at = new Date(created_at.getTime() + ri(1, 30) * 24 * 3600 * 1000);
    const status = due_at < NOW && rng() < 0.70 ? "done" : "open";

    taskRows.push({
      customer_id: p.id,
      owner_id: pick(brOwners),
      type: pick(TASK_TYPES),
      status,
      due_at: due_at.toISOString(),
      note: pick(TASK_NOTES),
      created_at: created_at.toISOString(),
    });
  }
  await batchInsert(supabase, "crm_tasks", taskRows);

  // ══════════════════════════════════════════════════════════════════════════
  // 6. Ringkasan validasi — angka diambil langsung dari Supabase
  // ══════════════════════════════════════════════════════════════════════════
  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("   RINGKASAN SEED DATA & VALIDASI TARGET");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  const TABLE_LIST = [
    "regions", "channels", "branches", "sales_owners",
    "customers", "orders", "leads", "nps_responses",
    "marketing_spend", "crm_tasks",
  ] as const;
  for (const t of TABLE_LIST) {
    const { count } = await supabase.from(t).select("*", { count: "exact", head: true });
    console.log(`   ${t.padEnd(20)} ${String(count ?? 0).padStart(7)} baris`);
  }

  type RpcRow = Record<string, unknown>;
  const asRows = (data: unknown): RpcRow[] => (Array.isArray(data) ? (data as RpcRow[]) : []);
  const reportFrom = MONTHS[RECENT_FIRST_IDX].firstOfMonth;
  const reportTo = toIsoDateLocal(YESTERDAY);
  const churnFrom = MONTHS[15].firstOfMonth;
  const validationErrors: string[] = [];

  const [joinedPage1, joinedPage2, trendRes, churnRes, cacRes] = await Promise.all([
    supabase.from("customers").select("joined_at").range(0, 999),
    supabase.from("customers").select("joined_at").range(1000, 1999),
    supabase.rpc("monthly_trend", { p_from: reportFrom, p_to: reportTo }),
    supabase.rpc("churn_by_region", { p_from: churnFrom, p_to: reportTo }),
    supabase.rpc("cac_by_channel", { p_from: reportFrom, p_to: reportTo }),
  ]);
  const joinedErr = joinedPage1.error ?? joinedPage2.error;
  if (joinedErr) throw new Error(`Gagal membaca customers: ${joinedErr.message}`);
  if (trendRes.error) throw new Error(`Gagal memanggil monthly_trend: ${trendRes.error.message}`);
  if (churnRes.error) throw new Error(`Gagal memanggil churn_by_region: ${churnRes.error.message}`);
  if (cacRes.error) throw new Error(`Gagal memanggil cac_by_channel: ${cacRes.error.message}`);

  // ── 1. Pelanggan baru per bulan ──────────────────────────────────────────────
  const joinedRows = [...(joinedPage1.data ?? []), ...(joinedPage2.data ?? [])];
  const newByMonth = new Map<string, number>();
  for (const row of joinedRows) {
    const key = toIsoDateLocal(new Date(row.joined_at)).slice(0, 7);
    newByMonth.set(key, (newByMonth.get(key) ?? 0) + 1);
  }

  console.log("\n   1) Pelanggan baru per bulan (12 bulan terakhir):");
  console.log("   " + "─".repeat(40));
  const recentKeys = MONTHS.slice(RECENT_FIRST_IDX).map((m) => m.key);
  for (const key of recentKeys) {
    const n = newByMonth.get(key) ?? 0;
    console.log(`   ${key}   ${String(n).padStart(3)} pelanggan`);
  }
  const extraCount = newByMonth.get(EXTRA_MONTH.key) ?? 0;
  console.log(`   ${EXTRA_MONTH.key}   ${String(extraCount).padStart(3)} pelanggan (cohort hari ini)`);

  const outOfRange = recentKeys.filter((key) => {
    const n = newByMonth.get(key) ?? 0;
    return n < 25 || n > 40;
  });
  if (outOfRange.length > 0) {
    validationErrors.push(`Jumlah pelanggan baru di luar 25–40: ${outOfRange.join(", ")}`);
  }
  if (extraCount === 0) validationErrors.push("Cohort hari ini masih kosong");

  // ── 2. Pendapatan per bulan ──────────────────────────────────────────────────
  const trendRows = asRows(trendRes.data);
  console.log("\n   2) Pendapatan per bulan (dari monthly_trend):");
  console.log("   " + "─".repeat(40));
  for (const row of trendRows) {
    const month = String(row.month ?? "").slice(0, 7);
    const revenue = Number(row.revenue ?? 0);
    console.log(`   ${month.padEnd(9)} ${formatRpM(revenue).padStart(14)}`);
  }
  const firstRevenue = Number(trendRows[0]?.revenue ?? 0);
  const lastRevenue = Number(trendRows[trendRows.length - 1]?.revenue ?? 0);
  const growth12m = firstRevenue > 0 ? ((lastRevenue - firstRevenue) / firstRevenue) * 100 : 0;
  console.log(
    `   Pertumbuhan 12 bulan: ${growth12m >= 0 ? "+" : ""}${growth12m.toFixed(1)}% ` +
    `(${MONTHS[6].key} → ${MONTHS[17].key})`,
  );
  if (growth12m < 20 || growth12m > 30) {
    validationErrors.push(`Pertumbuhan revenue ${growth12m.toFixed(1)}% di luar kisaran 20–30%`);
  }

  // ── 3. Churn Jawa Barat vs wilayah lain, 3 bulan terakhir ────────────────────
  const churnRows = asRows(churnRes.data);
  const rateOf = (row: RpcRow): number => Number(row.churn_rate ?? 0);
  const jabarRow = churnRows.find((r) => r.region_name === "Jawa Barat");
  const otherRows = churnRows.filter((r) => r.region_name !== "Jawa Barat");
  const jabarRate = jabarRow ? rateOf(jabarRow) : 0;
  const otherMax = otherRows.length > 0 ? Math.max(...otherRows.map(rateOf)) : 0;

  console.log("\n   3) Churn Jawa Barat vs wilayah lain (3 bulan terakhir):");
  console.log("   " + "─".repeat(72));
  console.log(
    `   ${"Wilayah".padEnd(22)} ${"Churn".padStart(9)} ${"Sebelumnya".padStart(12)} ${"Delta".padStart(9)}`,
  );
  console.log("   " + "─".repeat(72));
  for (const row of [...churnRows].sort((a, b) => rateOf(b) - rateOf(a))) {
    console.log(
      `   ${String(row.region_name ?? "").padEnd(22)} ` +
      `${rateOf(row).toFixed(2).padStart(8)}% ` +
      `${Number(row.prev_churn_rate ?? 0).toFixed(2).padStart(11)}% ` +
      `${Number(row.delta_pp ?? 0).toFixed(2).padStart(8)} pp`,
    );
  }
  console.log(
    `   Jawa Barat ${jabarRate.toFixed(2)}% vs tertinggi wilayah lain ${otherMax.toFixed(2)}% ` +
    `→ selisih ${(jabarRate - otherMax).toFixed(2)} pp`,
  );
  if (!(jabarRate > otherMax)) {
    validationErrors.push("Churn Jawa Barat bukan yang tertinggi pada 3 bulan terakhir");
  }

  // Indeks pelanggan per wilayah untuk churn kalender per bulan.
  const custRegion: Record<string, string> = {};
  for (const p of customerProfiles) custRegion[p.id] = p.region_name;
  const activeAllByMonth: Set<string>[] = Array.from({ length: 18 }, () => new Set<string>());
  const activeJabarByMonth: Set<string>[] = Array.from({ length: 18 }, () => new Set<string>());
  const activeOtherByMonth: Set<string>[] = Array.from({ length: 18 }, () => new Set<string>());
  for (const o of orderRows) {
    const t = new Date(o.ordered_at).getTime();
    for (let m = 0; m < 18; m++) {
      if (t >= MONTHS[m].start.getTime() && t <= MONTHS[m].end.getTime()) {
        activeAllByMonth[m].add(o.customer_id);
        if (custRegion[o.customer_id] === "Jawa Barat") activeJabarByMonth[m].add(o.customer_id);
        else activeOtherByMonth[m].add(o.customer_id);
        break;
      }
    }
  }
  function churnPct(prev: Set<string>, curr: Set<string>): number {
    if (prev.size === 0) return 0;
    let churned = 0;
    for (const id of prev) if (!curr.has(id)) churned++;
    return (churned / prev.size) * 100;
  }
  console.log("\n   Churn kalender 3 bulan penuh terakhir:");
  for (const m of [15, 16, 17]) {
    const j = churnPct(activeJabarByMonth[m - 1], activeJabarByMonth[m]);
    const o = churnPct(activeOtherByMonth[m - 1], activeOtherByMonth[m]);
    console.log(`   ${MONTHS[m].key}   Jawa Barat ${j.toFixed(1)}%   Wilayah lain ${o.toFixed(1)}%`);
    if (!(j > o)) {
      validationErrors.push(`Churn Jawa Barat bukan yang tertinggi pada ${MONTHS[m].key}`);
    }
  }

  // ── Validasi tambahan: CAC per kanal harus bisa dihitung ─────────────────────
  const cacRows = asRows(cacRes.data);
  console.log("\n   CAC per kanal (12 bulan terakhir):");
  for (const row of cacRows) {
    const newCustomers = Number(row.new_customers ?? 0);
    console.log(
      `   - ${String(row.channel_name ?? "").padEnd(15)} ` +
      `${String(newCustomers).padStart(4)} pelanggan baru, ` +
      `CAC ${formatRpM(Number(row.cac ?? 0))}`,
    );
  }
  if (cacRows.some((r) => Number(r.new_customers ?? 0) === 0)) {
    validationErrors.push("Masih ada kanal dengan 0 pelanggan baru → CAC tidak dapat dihitung");
  }

  // ── Konversi lead, NPS, dan RFM tetap dipertahankan ─────────────────────────
  const leadsTotalByMonth = new Array<number>(18).fill(0);
  const leadsWonByMonth = new Array<number>(18).fill(0);
  for (const l of leadRows) {
    const t = new Date(l.created_at).getTime();
    for (let m = 0; m < 18; m++) {
      if (t >= MONTHS[m].start.getTime() && t <= MONTHS[m].end.getTime()) {
        leadsTotalByMonth[m]++;
        if (l.stage === "Won") leadsWonByMonth[m]++;
        break;
      }
    }
  }
  console.log("\n   Konversi Lead per Kanal (18 Bulan):");
  for (const ch of channelList) {
    const chLeads = leadRows.filter((l) => l.channel_id === ch.id);
    const chWon = chLeads.filter((l) => l.stage === "Won").length;
    const pct = chLeads.length > 0 ? ((chWon / chLeads.length) * 100).toFixed(1) : "0.0";
    console.log(`   - ${ch.name.padEnd(15)} ${chWon}/${chLeads.length} (${pct}%)`);
  }

  const allNpsScores = npsLocal.map((n) => n.score);
  const jabarPengiriman3M = npsLocal
    .filter(
      (n) =>
        branchRegionName[n.branch_id] === "Jawa Barat" &&
        n.topic === "Pengiriman" &&
        new Date(n.responded_at) >= THREE_MONTHS_AGO,
    )
    .map((n) => n.score);
  console.log(`\n   NPS Nasional (18 bln): ${calcNps(allNpsScores) >= 0 ? "+" : ""}${calcNps(allNpsScores)}`);
  console.log(
    `   NPS Jawa Barat - Pengiriman (3 bln terakhir): ` +
    `${calcNps(jabarPengiriman3M) >= 0 ? "+" : ""}${calcNps(jabarPengiriman3M)} ` +
    `(n=${jabarPengiriman3M.length})`,
  );

  console.log("\n   Distribusi Segmen RFM (dari view customer_metrics):");
  const [{ data: rfmPage1, error: rfmErr1 }, { data: rfmPage2, error: rfmErr2 }] = await Promise.all([
    supabase.from("customer_metrics").select("rfm_segment").range(0, 999),
    supabase.from("customer_metrics").select("rfm_segment").range(1000, 1999),
  ]);
  const rfmErr = rfmErr1 ?? rfmErr2;
  const rfmRows = [...(rfmPage1 ?? []), ...(rfmPage2 ?? [])];
  if (rfmErr) {
    console.log(`   ⚠ Gagal membaca customer_metrics: ${rfmErr.message}`);
  } else {
    const totalCust = (rfmRows ?? []).length || 1;
    const counts: Record<string, number> = {};
    for (const r of rfmRows ?? []) {
      const seg = String((r as Record<string, unknown>).rfm_segment ?? "Lainnya");
      counts[seg] = (counts[seg] ?? 0) + 1;
    }
    for (const seg of ["Champions", "Loyal", "Potential", "At Risk", "Hibernating"]) {
      const c = counts[seg] ?? 0;
      const pct = ((c / totalCust) * 100).toFixed(1);
      console.log(`   - ${seg.padEnd(14)} ${String(c).padStart(5)} (${pct}%)`);
    }
  }

  if (validationErrors.length > 0) {
    throw new Error(`Validasi gagal:\n   - ${validationErrors.join("\n   - ")}`);
  }

  console.log("\n   ✅  Seed selesai! Semua validasi terpenuhi.\n");
}

void main().catch((err: unknown) => {
  console.error("Error:", err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
