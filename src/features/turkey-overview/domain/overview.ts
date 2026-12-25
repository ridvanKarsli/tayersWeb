import type { MultiPolygon, Polygon } from "geojson";
import { formatPercent } from "@/shared/lib/format";
import { byName } from "@/shared/lib/turkish";

/** Türkiye özeti: illerin sayımları, haritada gösterilen ölçü ve renk basamakları. */

export interface RiskCounts {
  readonly low: number;
  readonly medium: number;
  readonly high: number;
  readonly veryHigh: number;
}

/**
 * Bir ilin sayımları. Kayıtlı köy ve mahalleleri kapsar; kaydı ve nüfusu olmayan mezra ve yaylalar
 * haritada yer alır ama paylara girmez.
 */
export interface ProvinceOverview {
  readonly name: string;
  readonly slug: string;
  readonly settlementCount: number;
  readonly hamletCount: number;
  readonly singleExit: number;
  /** Tek çıkışlılardan ormanla temaslı olanlar. */
  readonly singleExitNearForest: number;
  /** Yol bağlantısı bulunamadığı için çıkışı hesaplanamayanlar. */
  readonly notEvaluated: number;
  readonly risk: RiskCounts;
  /** Riski yüksek ya da çok yüksek yerleşimlerin kayıtlı nüfusu. */
  readonly peopleAtHighRisk: number;
  /** Adının haritada yazılacağı yer. */
  readonly labelPoint: { readonly lon: number; readonly lat: number };
}

export interface ProvinceBoundary {
  readonly slug: string;
  readonly boundary: Polygon | MultiPolygon;
}

export const OVERVIEW_METRICS = ["risk", "single-exit"] as const;

export type OverviewMetric = (typeof OVERVIEW_METRICS)[number];

export const METRIC_LABELS: Readonly<Record<OverviewMetric, string>> = {
  risk: "Tahliye riski yüksek ya da çok yüksek olan köy ve mahallelerin payı",
  "single-exit": "Dışarıya tek bağımsız çıkışı olan köy ve mahallelerin payı",
};

export const METRIC_SHORT_LABELS: Readonly<Record<OverviewMetric, string>> = {
  risk: "Tahliye riski",
  "single-exit": "Tek çıkışlılar",
};

export function highRiskCount(risk: RiskCounts): number {
  return risk.high + risk.veryHigh;
}

/** Ormanla teması olmadığı için puan verilmeyen yerleşimler. */
export function noForestContactCount(province: ProvinceOverview): number {
  const { low, medium, high, veryHigh } = province.risk;
  const scored = low + medium + high + veryHigh;
  return Math.max(0, province.settlementCount - scored - province.notEvaluated);
}

/**
 * İlin ölçü değeri (0–1); ilde yerleşim yoksa `null`.
 *
 * İki ölçünün de paydası ilin bütün köy ve mahalleleridir. Risk payında payda yalnızca puanlananlar
 * olsaydı ormanı az olan il, birkaç düzine köyden hesaplanan oranla en riskli il gibi görünürdü.
 */
export function metricValue(province: ProvinceOverview, metric: OverviewMetric): number | null {
  if (province.settlementCount === 0) {
    return null;
  }
  const count = metric === "risk" ? highRiskCount(province.risk) : province.singleExit;
  return count / province.settlementCount;
}

/**
 * Renk basamaklarının alt sınırları. İki ölçü aynı sınırları kullanır: aynı renk iki haritada da
 * aynı payı anlatır.
 */
export const SHARE_BREAKS: readonly number[] = [0.05, 0.1, 0.2, 0.3];

/** Payın renk basamağı (0 en açık); pay yoksa `null`. */
export function shareStep(share: number | null): number | null {
  return share === null ? null : SHARE_BREAKS.filter((limit) => share >= limit).length;
}

/** Basamağın yazıyla gösterimi (ör. "%10 – %20", "%30 ve üstü"). */
export function stepLabel(step: number): string {
  const lower = SHARE_BREAKS[step - 1];
  const upper = SHARE_BREAKS[step];
  if (lower === undefined) {
    return `${formatPercent(upper ?? 0)} altı`;
  }
  return upper === undefined
    ? `${formatPercent(lower)} ve üstü`
    : `${formatPercent(lower)} – ${formatPercent(upper)}`;
}

/** Ölçüsü en yüksek il başta; eşitler ada göre. Yerleşimi olmayan il sona kalır. */
export function rankProvinces(
  provinces: readonly ProvinceOverview[],
  metric: OverviewMetric,
): ProvinceOverview[] {
  const value = (province: ProvinceOverview): number => metricValue(province, metric) ?? -1;
  return [...provinces].sort((a, b) => value(b) - value(a) || byName(a, b));
}

/** Payın yazılışı; aşağı yuvarlanır ki yazan sayı rengin basamağıyla çelişmesin (%9,8 → %9). */
export function formatShare(share: number | null): string {
  if (share !== null && share > 0 && share < 0.01) {
    return "%1'den az";
  }
  return formatPercent(share === null ? null : Math.floor(share * 100 + 1e-9) / 100);
}

export interface NationalTotals {
  readonly settlements: number;
  readonly singleExit: number;
  readonly singleExitNearForest: number;
  readonly highRisk: number;
  readonly peopleAtHighRisk: number;
}

export function nationalTotals(provinces: readonly ProvinceOverview[]): NationalTotals {
  const sum = (value: (province: ProvinceOverview) => number): number =>
    provinces.reduce((total, province) => total + value(province), 0);
  return {
    settlements: sum((p) => p.settlementCount),
    singleExit: sum((p) => p.singleExit),
    singleExitNearForest: sum((p) => p.singleExitNearForest),
    highRisk: sum((p) => highRiskCount(p.risk)),
    peopleAtHighRisk: sum((p) => p.peopleAtHighRisk),
  };
}
