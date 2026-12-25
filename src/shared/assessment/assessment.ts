/**
 * Değerlendirme sonuçlarının ortak sözlüğü: risk sınıfları, değerlendirme durumu ve çıkış sayısı
 * kümeleri. Harita ve yerleşim sayfası aynı kavramları aynı adla ve aynı renkle gösterir.
 */

export const RISK_CLASSES = ["Düşük", "Orta", "Yüksek", "Çok yüksek"] as const;

export type RiskClass = (typeof RISK_CLASSES)[number];

export const ASSESSMENT_STATUSES = [
  "SCORED",
  "NO_FOREST_CONTACT",
  "NOT_EVALUATED",
  "NOT_COMPUTED",
] as const;

export type AssessmentStatus = (typeof ASSESSMENT_STATUSES)[number];

/** Puanı olmayan yerleşimde puanın yerine yazılan neden. */
export const STATUS_LABELS: Readonly<Record<AssessmentStatus, string>> = {
  SCORED: "Puanlandı",
  NO_FOREST_CONTACT: "Orman eşiğin altında, puan verilmedi",
  NOT_EVALUATED: "Yol bağlantısı bulunamadı, puan verilemedi",
  NOT_COMPUTED: "Henüz hesaplanmadı",
};

/** Yerleşimin idari türü; `HAMLET`: köy ya da mahalle kaydı ve nüfusu olmayan mezra, yayla. */
export const SETTLEMENT_KINDS = ["VILLAGE", "NEIGHBORHOOD", "HAMLET"] as const;

export type SettlementKind = (typeof SETTLEMENT_KINDS)[number];

export const KIND_LABELS: Readonly<Record<SettlementKind, string>> = {
  VILLAGE: "Köy",
  NEIGHBORHOOD: "Mahalle",
  HAMLET: "Mezra ya da yayla",
};

export type RiskGroup = RiskClass | "none";

export const RISK_GROUPS: readonly RiskGroup[] = [...RISK_CLASSES, "none"];

/**
 * Sınıf renkleri: sarıdan koyu kırmızıya sıralı; renk körlüğünde de açıklıktan ayırt edilir.
 * Renk tek başına anlam taşımaz: sınıf adı her yerde yazıyla da gösterilir.
 */
export const RISK_COLORS: Readonly<Record<RiskGroup, string>> = {
  Düşük: "#f2d16b",
  Orta: "#ec9a3c",
  Yüksek: "#c8451f",
  "Çok yüksek": "#8f1d21",
  none: "#9aa39d",
};

/** Sınıf renginin üstüne yazılan yazının rengi. */
export const RISK_TEXT_COLORS: Readonly<Record<RiskGroup, string>> = {
  Düşük: "#2b2205",
  Orta: "#2b1602",
  Yüksek: "#ffffff",
  "Çok yüksek": "#ffffff",
  none: "#11231e",
};

export const RISK_GROUP_LABELS: Readonly<Record<RiskGroup, string>> = {
  Düşük: "Düşük",
  Orta: "Orta",
  Yüksek: "Yüksek",
  "Çok yüksek": "Çok yüksek",
  none: "Puan yok",
};

/**
 * Ekranda gösterilen puan. Aşağı yuvarlanır: 64,6 "65" yazılsaydı bir üst sınıfın eşiğine ulaşmış
 * görünürdü.
 */
export function displayScore(score: number): number {
  return Math.floor(score);
}

/** Hesap çıkışları bu sayıda keser; "10" aslında "10 ya da daha fazla" demektir. */
const MAX_COUNTED_EXITS = 10;

export function exitCountText(exits: number): string {
  return exits >= MAX_COUNTED_EXITS ? `${MAX_COUNTED_EXITS}+` : String(exits);
}

/** Bağımsız (düğüm-ayrık) çıkış sayısı kümeleri (1, 2, 3+). */
export const EXIT_BUCKETS = ["1", "2", "3+", "none"] as const;

export type ExitBucket = (typeof EXIT_BUCKETS)[number];

export const EXIT_BUCKET_LABELS: Readonly<Record<ExitBucket, string>> = {
  "1": "Tek çıkış",
  "2": "2 çıkış",
  "3+": "3 ve üstü",
  none: "Hesaplanamadı",
};

export function exitBucket(nodeDisjointExits: number | null): ExitBucket {
  if (nodeDisjointExits === null || nodeDisjointExits < 1) {
    return "none";
  }
  if (nodeDisjointExits === 1) {
    return "1";
  }
  return nodeDisjointExits === 2 ? "2" : "3+";
}
