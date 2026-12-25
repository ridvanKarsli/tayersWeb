import {
  displayScore,
  exitCountText,
  KIND_LABELS,
  STATUS_LABELS,
} from "@/shared/assessment/assessment";
import type { RiskRules } from "@/shared/assessment/riskRules";
import { formatCount, formatDistance, formatPercent } from "@/shared/lib/format";
import {
  commonBearing,
  criticalLengthM,
  hasCriticalPoints,
  sideBySide,
  startsAway,
  type AccessResult,
  type Doubt,
  type ExitRoute,
  type FireResult,
  type SettlementDetail,
} from "../domain/settlementDetail";

/** Yerleşim sayfasının cümleleri. */

const DIRECTIONS = [
  "kuzey",
  "kuzeydoğu",
  "doğu",
  "güneydoğu",
  "güney",
  "güneybatı",
  "batı",
  "kuzeybatı",
] as const;

export function directionName(bearingDeg: number): string {
  return DIRECTIONS[Math.round(bearingDeg / 45) % DIRECTIONS.length] ?? DIRECTIONS[0];
}

/** Adın altındaki satır: "Mahalle, 991 kişi, yaklaşık 366 hane". */
export function identityLine({ settlement }: SettlementDetail): string {
  const { kind, population, households } = settlement;
  const parts = [
    KIND_LABELS[kind],
    population === null ? "nüfus kaydı yok" : formatCount(population, " kişi"),
    ...(households === null ? [] : [`yaklaşık ${formatCount(households)} hane`]),
  ];
  return parts.join(", ");
}

export function verdict({ fire, status }: SettlementDetail): string {
  return status === "SCORED" && fire?.riskClass
    ? `${fire.riskClass} tahliye riski`
    : STATUS_LABELS[status];
}

/** Sonucun düz Türkçe özeti; her madde tek başına okunur. */
export function summaryLines(detail: SettlementDetail, rules: RiskRules): string[] {
  const { access, fire, status } = detail;
  return [
    ...(access ? exitLines(access) : []),
    ...(access ? householdLines(detail, access) : []),
    ...(access && fire ? forestLines(access, fire, rules) : []),
    ...statusLines(status, rules),
  ];
}

function exitLines(access: AccessResult): string[] {
  const exits = access.nodeDisjointExits;
  if (exits === null) {
    return ["Yol ağına bağlantısı bulunamadığı için çıkışları sayılamadı."];
  }
  if (exits === 0) {
    return ["Yol verisinde buradan açık alana giden yol yok."];
  }
  if (exits === 1) {
    const [only] = access.exits;
    const route = only ? `: ${lengthText(only)}${whereTo(only)}` : "";
    const closure =
      (access.edgeDisjointExits ?? 1) > 1
        ? `Yollar ayrılıyor ama hepsi aynı kavşaktan geçiyor; orası kapanırsa dışarıya yol kalmaz.${hasCriticalPoints(access) ? "" : " Kavşağın yeri haritada gösterilemiyor."}`
        : closureText(access);
    return [`Buradan açık alana tek bağımsız yol var${route}.`, closure];
  }
  const bearing = commonBearing(access.exits);
  const groups = sideBySide(access.exits);
  return [
    `Buradan açık alana ${exitCountText(exits)} bağımsız yol var; biri kapanırsa en az ${exits - 1} yol kalır.`,
    ...(bearing === null
      ? []
      : [
          `Hesaba giren yolların hepsi ${directionName(bearing)} yönünde; o yandan gelen bir yangın hepsini birden kesebilir. Başka yöne giden, daha uzun ya da bu yollardan ayrılan yollar olabilir: haritaya bakın.`,
        ]),
    ...(groups.length > 0
      ? [
          `${groups.map(exitNumbers).join("; ")} yan yana gidiyor (bölünmüş yolun iki şeridi olabilir); aynı yangında birlikte kapanabilirler.`,
        ]
      : []),
  ];
}

function closureText(access: AccessResult): string {
  const length = criticalLengthM(access);
  if (length > 0) {
    return `Yolun kırmızı çizilen ${formatDistance(length)} bölümünün herhangi bir yeri kapanırsa dışarıya yol kalmaz.`;
  }
  return hasCriticalPoints(access)
    ? "Haritada kırmızı halkalı kavşak kapanırsa dışarıya yol kalmaz."
    : "Bu yolda bir kavşak ya da yol parçası kapanırsa dışarıya yol kalmaz.";
}

/** Çizgi yerleşimden uzakta başlıyorsa aradaki boşluk uzunluğun yanında söylenir. */
export function lengthText(exit: ExitRoute): string {
  const length = formatDistance(exit.lengthM);
  return startsAway(exit)
    ? `${length} (yerleşimden ${formatDistance(exit.gapM)} ötede başlıyor)`
    : length;
}

function whereTo(exit: ExitRoute): string {
  const direction = exit.bearingDeg === null ? "" : `, ${directionName(exit.bearingDeg)} yönünde`;
  return `${direction}${exit.endsNear ? `, ${exit.endsNear} yakınında bitiyor` : ""}`;
}

function householdLines({ settlement }: SettlementDetail, access: AccessResult): string[] {
  const { covaRequiredExits: required, covaDeficit: deficit, nodeDisjointExits: exits } = access;
  if (settlement.households === null || required === null || deficit === null || exits === null) {
    return [];
  }
  const households = formatCount(settlement.households);
  return [
    deficit
      ? `${households} hane için en az ${required} yol gerekir; burada ${exits} var.`
      : `${households} hane için gereken yol sayısı (en az ${required}) sağlanıyor.`,
  ];
}

function forestLines(access: AccessResult, fire: FireResult, rules: RiskRules): string[] {
  if (fire.exitForestRatio === null || access.exits.length === 0) {
    return [];
  }
  const corridor = formatDistance(rules.exitCorridorM);
  const share = formatPercent(fire.exitForestRatio);
  return [
    access.exits.length === 1
      ? `Bu yolun ilk ${corridor} boyunca orman payı ${share}.`
      : `Ormandan en az geçen yolun bile ilk ${corridor} boyunca orman payı ${share}.`,
  ];
}

function statusLines(status: SettlementDetail["status"], rules: RiskRules): string[] {
  const { edgeDistanceM, radiusM, minRatio } = rules.forestContact;
  switch (status) {
    case "SCORED":
      return [];
    case "NO_FOREST_CONTACT":
      return [
        `Risk puanı verilmedi: kenarına ${formatDistance(edgeDistanceM)} kadar yakın orman yok ve ${formatDistance(radiusM)} çevresinin ${formatPercent(minRatio)} kadarından azı orman. Bu, risk olmadığı anlamına gelmez.`,
      ];
    case "NOT_EVALUATED":
      return ["Çıkışları sayılamayan yerleşime risk puanı verilmez."];
    case "NOT_COMPUTED":
      return ["Sonucu yeniden hesaplanıyor; birkaç saat sonra yeniden bakın."];
  }
}

export const DOUBT_TEXTS: Readonly<Record<Doubt, string>> = {
  location:
    "Yerleşimin haritadaki yeri doğrulanamadı: işaretli noktanın çevresinde ne yol ne yapı görünüyor. Gerçek yeri farklıysa sonuç da farklıdır.",
  "no-road-data":
    "Yerleşim adadaysa sonuç doğrudur: karaya yol yoktur, tahliye denizden yapılır. Ada değilse ve burada yaşayanlar varsa büyük olasılıkla yol verisi eksiktir.",
  "far-from-road":
    "Haritadaki en yakın yol yerleşimin kenarına ulaşmıyor; aradaki yol haritada yok. Gerçekte daha fazla çıkış olabilir.",
  "roads-unmapped":
    "Yerleşimin yolları haritada eksik ya da kopuk. Çıkışlar en yakın bağlı yoldan sayıldı; gerçekte daha fazla çıkış olabilir.",
  "nearest-junction":
    "Çıkışlar yerleşime en yakın kavşaktan sayıldı. Köyün o kavşağa uğramayan başka bir yolu varsa gerçekte daha fazla çıkış olabilir.",
  "approximate-population":
    "Nüfus kaydıyla eşleşme ad benzerliğine dayanıyor; yazan nüfus yakındaki başka bir yerin olabilir.",
};

/** Yolun geçtiği yerler ve vardığı yer: "Sındı üzerinden, Yaka yakınına". */
export function routeText(exit: ExitRoute): string | null {
  const via = exit.passesBy.filter((name) => name !== exit.endsNear).slice(0, 3);
  const parts = [
    via.length > 0 ? `${joinNames(via)} üzerinden` : null,
    exit.endsNear ? `${exit.endsNear} yakınına` : null,
  ].filter((part) => part !== null);
  return parts.length > 0 ? parts.join(", ") : null;
}

export function joinNames(names: readonly string[]): string {
  return names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} ve ${names.at(-1)}`;
}

/** "1. ve 3. çıkış": çizgilerin ucundaki etiket ve ortak kesim notu. */
export function exitNumbers(numbers: readonly number[]): string {
  return `${joinNames(numbers.map((number) => `${number}.`))} çıkış`;
}

/** Paylaşılan bağlantının açıklaması. */
export function pageDescription(detail: SettlementDetail): string {
  const { settlement, access, fire, status } = detail;
  const exits = access?.nodeDisjointExits ?? null;
  const exitText =
    exits === null
      ? "çıkış yolları sayılamadı"
      : exits === 1
        ? "tek bağımsız çıkış yolu var"
        : `${exitCountText(exits)} bağımsız çıkış yolu var`;
  const riskText =
    status === "SCORED" && fire?.riskClass && fire.riskScore !== null
      ? ` Orman yangınında tahliye riski: ${fire.riskClass.toLocaleLowerCase("tr-TR")} (${displayScore(fire.riskScore)}/100).`
      : "";
  return `${settlement.name}, ${settlement.districtName} / ${settlement.provinceName}: ${exitText}.${riskText}`;
}
