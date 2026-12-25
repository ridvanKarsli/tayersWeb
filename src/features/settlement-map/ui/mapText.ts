import {
  EXIT_BUCKET_LABELS,
  EXIT_BUCKETS,
  exitCountText,
  RISK_GROUP_LABELS,
  RISK_GROUPS,
} from "@/shared/assessment/assessment";
import type { SettlementPoint } from "@/shared/assessment/settlement";
import { formatCount } from "@/shared/lib/format";
import type { MapFilter } from "../domain/mapFilter";
import type { ListOrder, ProvinceMap } from "../domain/provinceMap";

export function describePopulation(point: SettlementPoint): string {
  return point.population === null ? "Nüfus kaydı yok" : formatCount(point.population, " kişi");
}

/** Listedeki satırın ikinci yarısı: "Köyceğiz, 461 kişi, tek çıkış". */
export function listLine(point: SettlementPoint): string {
  const exits = point.nodeDisjointExits;
  const exitText =
    exits === null
      ? "çıkış hesaplanamadı"
      : exits === 1
        ? "tek çıkış"
        : `${exitCountText(exits)} çıkış`;
  const population =
    point.population === null ? "nüfus kaydı yok" : formatCount(point.population, " kişi");
  return `${point.districtName}, ${population}, ${exitText}`;
}

export const ORDER_LABELS: Readonly<Record<ListOrder, string>> = {
  risk: "Riske göre",
  population: "Nüfusa göre",
  name: "Ada göre",
};

/** Açık süzgecin bir satırlık özeti: ekranda sayının yanında, kâğıtta başlığın altında durur. */
export function describeFilter(filter: MapFilter, map: ProvinceMap): string | null {
  const district = map.districts.find(({ slug }) => slug === filter.districtSlug);
  const chosen = <K extends string>(
    all: readonly K[],
    picked: ReadonlySet<K>,
    labels: Readonly<Record<K, string>>,
  ): string | null =>
    picked.size === all.length
      ? null
      : all
          .filter((key) => picked.has(key))
          .map((key) => labels[key].toLocaleLowerCase("tr-TR"))
          .join(", ") || "hiçbiri";
  const risk = chosen(RISK_GROUPS, filter.riskGroups, RISK_GROUP_LABELS);
  const exits = chosen(EXIT_BUCKETS, filter.exitBuckets, EXIT_BUCKET_LABELS);
  const parts = [
    district ? `${district.name} ilçesi` : null,
    risk ? `risk: ${risk}` : null,
    exits ? `çıkış: ${exits}` : null,
  ].filter((part) => part !== null);
  return parts.length > 0 ? parts.join("; ") : null;
}
