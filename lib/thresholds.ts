import type { StatusTone } from "@/components/ui/status-badge";

/**
 * Ambang batas status KPI untuk Dashboard CRM BI.
 * Disimpan di satu tempat agar konsisten di seluruh kartu, gauge, dan peringatan.
 */

export const KPI_THRESHOLDS = {
  /**
   * Pertumbuhan Revenue (%) dibanding periode sebelumnya:
   * - >= 0%   : Sehat (pendapatan bertumbuh atau terjaga)
   * - -5%..0% : Perhatian (kontraksi ringan, perlu pemantauan)
   * - < -5%   : Bahaya (penurunan signifikan terhadap target)
   */
  revenueDeltaPct: {
    healthyMin: 0,
    warningMin: -5,
  },

  /**
   * Churn Rate (%) pada periode berjalan:
   * - <= 8%    : Sehat (retensi masih dalam toleransi bisnis)
   * - 8%..10%  : Perhatian (kebocoran pelanggan mulai meningkat)
   * - > 10%    : Bahaya (melebihi batas toleransi, perlu tindakan)
   *
   * Ambang lama 4%/6% terlalu ketat untuk pola churn CRM saat ini: sebagian
   * besar wilayah berada di kisaran 8–15%, sehingga hampir semuanya berstatus
   * bahaya. Batas diperlonggar agar status membedakan kondisi yang benar-benar
   * sehat, perlu perhatian, dan kritis.
   */
  churnRate: {
    healthyMax: 8,
    warningMax: 10,
  },

  /**
   * Perubahan CLV (%) dibanding periode sebelumnya:
   * - >= 5%   : Peluang (nilai pelanggan naik, layak ekspansi/upsell)
   * - 0%..5%  : Sehat (nilai umur pelanggan stabil)
   * - -5%..0% : Perhatian (penurunan ringan pada margin atau frekuensi)
   * - < -5%   : Bahaya (erosi nilai pelanggan signifikan)
   */
  clvDeltaPct: {
    opportunityMin: 5,
    healthyMin: 0,
    warningMin: -5,
  },

  /**
   * Conversion Rate lead menjadi Won (%):
   * - >= 25%  : Sehat (konversi pipeline penjualan efektif)
   * - 15%..25%: Perhatian (perlu evaluasi kualifikasi atau tindak lanjut)
   * - < 15%   : Bahaya (kebocoran pipeline tinggi)
   */
  conversionRate: {
    healthyMin: 25,
    warningMin: 15,
  },

  /**
   * Net Promoter Score (-100 sampai +100):
   * - >= 30   : Sehat (mayoritas pelanggan puas & siap merekomendasikan)
   * - 0..30   : Perhatian (loyalitas rentan, detractor mulai mendekati promoter)
   * - < 0     : Bahaya (detractor lebih banyak dari promoter, risiko churn tinggi)
   */
  nps: {
    healthyMin: 30,
    warningMin: 0,
  },

  /**
   * Rasio CLV terhadap CAC (docs/metric-dictionary.md §6):
   * - >= 3    : Sehat (akuisisi menghasilkan nilai umur >= 3x biaya)
   * - 1.5..3  : Perhatian (margin pengembalian akuisisi menipis)
   * - < 1.5   : Bahaya (biaya akuisisi mendekati atau melebihi nilai pelanggan)
   */
  clvCacRatio: {
    healthyMin: 3,
    warningMin: 1.5,
  },
} as const;

export function getRevenueStatus(deltaPct: number): StatusTone {
  if (deltaPct >= KPI_THRESHOLDS.revenueDeltaPct.healthyMin) return "healthy";
  if (deltaPct >= KPI_THRESHOLDS.revenueDeltaPct.warningMin) return "warning";
  return "danger";
}

export function getChurnStatus(churnRate: number): StatusTone {
  if (churnRate <= KPI_THRESHOLDS.churnRate.healthyMax) return "healthy";
  if (churnRate <= KPI_THRESHOLDS.churnRate.warningMax) return "warning";
  return "danger";
}

export function getClvStatus(deltaPct: number): StatusTone {
  if (deltaPct >= KPI_THRESHOLDS.clvDeltaPct.opportunityMin) return "opportunity";
  if (deltaPct >= KPI_THRESHOLDS.clvDeltaPct.healthyMin) return "healthy";
  if (deltaPct >= KPI_THRESHOLDS.clvDeltaPct.warningMin) return "warning";
  return "danger";
}

export function getConversionStatus(conversionRate: number): StatusTone {
  if (conversionRate >= KPI_THRESHOLDS.conversionRate.healthyMin) {
    return "healthy";
  }
  if (conversionRate >= KPI_THRESHOLDS.conversionRate.warningMin) {
    return "warning";
  }
  return "danger";
}

export function getNpsStatus(nps: number): StatusTone {
  if (nps >= KPI_THRESHOLDS.nps.healthyMin) return "healthy";
  if (nps >= KPI_THRESHOLDS.nps.warningMin) return "warning";
  return "danger";
}

export function getClvCacStatus(ratio: number): StatusTone {
  if (ratio >= KPI_THRESHOLDS.clvCacRatio.healthyMin) return "healthy";
  if (ratio >= KPI_THRESHOLDS.clvCacRatio.warningMin) return "warning";
  return "danger";
}
