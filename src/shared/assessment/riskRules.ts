import { formatDistance } from "@/shared/lib/format";
import type { RiskClass } from "./assessment";

/**
 * Hesabın kuralları: sınıf aralıkları, puanın bölümleri ve tanımların eşikleri. Analiz motoru her
 * hesapta kullandığını yazar; arayüz kendi kopyasını tutmaz.
 */
export interface RiskRules {
  readonly classes: readonly {
    readonly name: RiskClass;
    readonly min: number;
    readonly max: number;
  }[];
  /** Dizideki sıra çıkış sayısıdır: ilk değer hiç çıkış olmadığında verilen puan. */
  readonly exitPoints: readonly number[];
  readonly exitForestMax: number;
  readonly capacityMax: number;
  readonly surroundingsMax: number;
  readonly historyMax: number;
  /** Bu kadar uydu noktasında geçmiş yangın puanı tavana ulaşır. */
  readonly historySaturation: number;
  readonly historyYears: number;
  readonly historyRadiusM: number;
  /** Çıkış yollarının orman payının ölçüldüğü ilk kesim. */
  readonly exitCorridorM: number;
  readonly maxCountedExits: number;
  readonly openArea: {
    readonly minDistanceM: number;
    readonly forestRadiusM: number;
    readonly maxForestRatio: number;
    readonly relaxedMaxForestRatio: number;
  };
  readonly forestContact: {
    readonly edgeDistanceM: number;
    readonly radiusM: number;
    readonly minRatio: number;
  };
  /** Hane sayısına göre gereken en az çıkış; son satırın üst sınırı yoktur. */
  readonly requiredExits: readonly {
    readonly maxHouseholds: number | null;
    readonly exits: number;
  }[];
}

export const RISK_PARTS = ["exits", "exitForest", "capacity", "surroundings", "history"] as const;

export type RiskPart = (typeof RISK_PARTS)[number];

export interface RiskPartRule {
  readonly part: RiskPart;
  readonly label: string;
  /** Puanın nasıl verildiği, bir satırda. */
  readonly hint: string;
  readonly max: number;
}

/** Puanın bölümleri; yöntem sayfası ile yerleşimin puan dökümü aynı adları kullanır. */
export function riskPartRules(rules: RiskRules): RiskPartRule[] {
  const [noExit = 0, ...withExits] = rules.exitPoints;
  const byExits = withExits.map((points, index) => `${index + 1} çıkışta ${points}`).join(", ");
  return [
    {
      part: "exits",
      label: "Bağımsız çıkış sayısı",
      hint: `Hiç çıkış yoksa ${noExit}, ${byExits}, daha fazlasında 0`,
      max: Math.max(...rules.exitPoints),
    },
    {
      part: "exitForest",
      label: "Çıkış yollarının ormandan geçmesi",
      hint: `Ormandan en az geçen çıkışın ilk ${formatDistance(rules.exitCorridorM)} boyunca orman payı`,
      max: rules.exitForestMax,
    },
    {
      part: "capacity",
      label: "Hane sayısına göre çıkış yeterliliği",
      hint: "Çıkış sayısı hane sayısına göre gerekenden azsa tam puan",
      max: rules.capacityMax,
    },
    {
      part: "surroundings",
      label: "Çevredeki orman",
      hint: `${formatDistance(rules.forestContact.radiusM)} çevredeki orman payı`,
      max: rules.surroundingsMax,
    },
    {
      part: "history",
      label: "Geçmiş yangınlar",
      hint: `Son ${rules.historyYears} yılda ${formatDistance(rules.historyRadiusM)} çevrede uydunun gördüğü nokta; ${rules.historySaturation} ve üstünde tam puan`,
      max: rules.historyMax,
    },
  ];
}
