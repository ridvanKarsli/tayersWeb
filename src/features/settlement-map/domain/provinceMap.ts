import type { RiskGroup } from "@/shared/assessment/assessment";
import { isHighRisk, riskGroupOf, type SettlementPoint } from "@/shared/assessment/settlement";
import { byName, foldForSearch, searchWords } from "@/shared/lib/turkish";

/** Bir ilin yerleşimleri: arama, sıralama ve ilçe özeti kuralları. */

export interface Bounds {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

export interface ProvinceSummary {
  readonly name: string;
  readonly slug: string;
  readonly settlementCount: number;
  readonly bounds: Bounds;
}

export interface District {
  readonly name: string;
  readonly slug: string;
}

export interface ProvinceMap {
  readonly province: ProvinceSummary;
  /** Puanların en son hesaplandığı an; hiç hesaplanmadıysa `null`. */
  readonly updatedAt: Date | null;
  readonly districts: readonly District[];
  readonly settlements: readonly SettlementPoint[];
}

/**
 * Ada göre arama. "Mesudiye köyü" ve "Datça Mesudiye" de Mesudiye'yi bulur: tür adları atlanır,
 * adda geçmeyen kelime ilçe adında aranır. Adı aranan metinle başlayan yerler önce gelir.
 */
export function searchSettlements(
  points: readonly SettlementPoint[],
  query: string,
  limit = 10,
): SettlementPoint[] {
  const words = searchWords(query);
  const found = points.flatMap((point) => {
    const rank = nameRank(point, words);
    return rank === null ? [] : [{ point, rank }];
  });
  return found
    .sort((a, b) => a.rank - b.rank || byName(a.point, b.point))
    .slice(0, limit)
    .map(({ point }) => point);
}

/** 0: ad kelimeyle başlıyor, 1: adın bir kelimesi başlıyor, 2: adın içinde geçiyor. */
function nameRank(point: SettlementPoint, words: readonly string[]): number | null {
  const name = foldForSearch(point.name);
  const district = foldForSearch(point.districtName);
  const inName = words.filter((word) => name.includes(word));
  if (
    inName.length === 0 ||
    words.some((word) => !name.includes(word) && !district.includes(word))
  ) {
    return null;
  }
  return Math.min(
    ...inName.map((word) => (name.startsWith(word) ? 0 : name.includes(` ${word}`) ? 1 : 2)),
  );
}

export const LIST_ORDERS = ["risk", "population", "name"] as const;

export type ListOrder = (typeof LIST_ORDERS)[number];

/** Öncelik listesi; puanı ya da nüfusu olmayan yerleşim o sıralamada sona kalır. */
export function sortSettlements(
  points: readonly SettlementPoint[],
  order: ListOrder,
): SettlementPoint[] {
  const descending = (a: number | null, b: number | null): number => (b ?? -1) - (a ?? -1);
  const byRisk = (a: SettlementPoint, b: SettlementPoint): number =>
    descending(a.riskScore, b.riskScore);
  const byPopulation = (a: SettlementPoint, b: SettlementPoint): number =>
    descending(a.population, b.population);
  const rules: Record<ListOrder, (a: SettlementPoint, b: SettlementPoint) => number> = {
    risk: (a, b) => byRisk(a, b) || byPopulation(a, b) || byName(a, b),
    population: (a, b) => byPopulation(a, b) || byRisk(a, b) || byName(a, b),
    name: (a, b) => byName(a, b) || a.id - b.id,
  };
  return [...points].sort(rules[order]);
}

export interface DistrictSummary {
  readonly name: string;
  readonly slug: string;
  readonly total: number;
  readonly highRisk: number;
  readonly singleExit: number;
  readonly risk: ReadonlyMap<RiskGroup, number>;
}

/** İlçelerin dağılımı; riski yüksek yerleşimi çok olan başta. */
export function summarizeDistricts(
  districts: readonly District[],
  points: readonly SettlementPoint[],
): DistrictSummary[] {
  return districts
    .map((district): DistrictSummary => {
      const own = points.filter((point) => point.districtSlug === district.slug);
      return {
        name: district.name,
        slug: district.slug,
        total: own.length,
        highRisk: own.filter(isHighRisk).length,
        singleExit: own.filter((point) => point.nodeDisjointExits === 1).length,
        risk: countBy(own, riskGroupOf),
      };
    })
    .sort((a, b) => b.highRisk - a.highRisk || byName(a, b));
}

export function countBy<K extends string>(
  points: readonly SettlementPoint[],
  key: (point: SettlementPoint) => K,
): ReadonlyMap<K, number> {
  const counts = new Map<K, number>();
  for (const point of points) {
    const k = key(point);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return counts;
}
