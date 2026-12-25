import {
  displayScore,
  exitCountText,
  STATUS_LABELS,
  type AssessmentStatus,
  type RiskClass,
  type RiskGroup,
  type SettlementKind,
} from "./assessment";

/** Bir yerleşimin haritalarda ve listelerde görünen özeti. */
export interface SettlementPoint {
  readonly id: number;
  readonly name: string;
  readonly kind: SettlementKind;
  readonly slug: string;
  readonly districtName: string;
  readonly districtSlug: string;
  readonly lon: number;
  readonly lat: number;
  readonly population: number | null;
  readonly nodeDisjointExits: number | null;
  readonly riskScore: number | null;
  readonly riskClass: RiskClass | null;
  readonly status: AssessmentStatus;
}

export function riskGroupOf(point: SettlementPoint): RiskGroup {
  return point.riskClass ?? "none";
}

export function isHighRisk(point: SettlementPoint): boolean {
  return point.riskClass === "Yüksek" || point.riskClass === "Çok yüksek";
}

export function settlementPath(
  provinceSlug: string,
  point: Pick<SettlementPoint, "districtSlug" | "slug">,
): string {
  return `/yerlesim/${provinceSlug}/${point.districtSlug}/${point.slug}`;
}

export function describeExits(exits: number | null): string {
  if (exits === null) {
    return "Çıkış sayısı hesaplanamadı";
  }
  if (exits === 0) {
    return "Yol verisinde çıkış bulunamadı";
  }
  return exits === 1 ? "Tek bağımsız çıkış" : `${exitCountText(exits)} bağımsız çıkış`;
}

export function describeRisk(point: SettlementPoint): string {
  return point.riskClass === null || point.riskScore === null
    ? STATUS_LABELS[point.status]
    : `${point.riskClass} tahliye riski, ${displayScore(point.riskScore)}/100`;
}
