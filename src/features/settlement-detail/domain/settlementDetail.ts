import type {
  FeatureCollection,
  Geometry,
  LineString,
  MultiLineString,
  MultiPoint,
  MultiPolygon,
  Point,
  Polygon,
  Position,
} from "geojson";
import type { AssessmentStatus, RiskClass, SettlementKind } from "@/shared/assessment/assessment";
import { RISK_PARTS, type RiskPart } from "@/shared/assessment/riskRules";
import { distanceM } from "@/shared/lib/distance";
import type { SettlementPoint } from "@/shared/assessment/settlement";

export interface SettlementIdentity {
  readonly id: number;
  readonly name: string;
  readonly kind: SettlementKind;
  readonly slug: string;
  readonly provinceName: string;
  readonly provinceSlug: string;
  readonly districtName: string;
  readonly districtSlug: string;
  /** Nüfus kaydıyla eşleşme ad benzerliğine dayanıyor; başka bir yerin nüfusu olabilir. */
  readonly approximateMatch: boolean;
  readonly population: number | null;
  readonly households: number | null;
  readonly lon: number;
  readonly lat: number;
  readonly footprint: Polygon | MultiPolygon | null;
}

export interface ExitRoute {
  readonly number: number;
  readonly lengthM: number;
  /** İlk kilometrelerdeki orman payı. */
  readonly forestRatio: number | null;
  /** Yol verisinde stabilize ya da toprak diye kayıtlı kesimlerin payı. */
  readonly trackRatio: number | null;
  /** Yerleşimden bakınca yolun gittiği yön (0 kuzey, 90 doğu). */
  readonly bearingDeg: number | null;
  /** Yolun içinden ya da yanından geçtiği yerleşimler, yakından uzağa. */
  readonly passesBy: readonly string[];
  /** Vardığı açık alana en yakın yerleşim. */
  readonly endsNear: string | null;
  /** Öteki çıkışlarla aynı yolu kullandığı kesimin uzunluğu ve o çıkışların numaraları. */
  readonly sharedLengthM: number;
  readonly sharedWith: readonly number[];
  /** Çizginin başladığı nokta ile yerleşimin kenarı arasındaki uzaklık. */
  readonly gapM: number;
  readonly geometry: LineString | MultiLineString;
  /** Stabilize ve toprak kesimler, `geometry` ile aynı yönde. */
  readonly trackGeometry: LineString | MultiLineString | null;
}

export interface AccessResult {
  /** Hiçbir kavşağı paylaşmayan çıkış sayısı. */
  readonly nodeDisjointExits: number | null;
  /** Hiçbir yol parçasını paylaşmayan (kavşak paylaşabilen) çıkış sayısı. */
  readonly edgeDisjointExits: number | null;
  readonly covaRequiredExits: number | null;
  readonly covaDeficit: boolean | null;
  readonly exits: readonly ExitRoute[];
  readonly criticalNodes: MultiPoint | Point | null;
  readonly criticalEdges: MultiLineString | LineString | null;
  readonly computedAt: Date;
  /** Noktanın çevresinde ne yol ne yapı izi var: konum doğrulanmalı. */
  readonly locationDoubt: boolean;
  /** Alanın içinden yol geçmiyor: çıkış en yakın yoldan sayıldı. */
  readonly roadsUnmapped: boolean;
}

/** Risk puanının bölümleri; `null` olan bölüm bilinmediği için 0 sayılmıştır. */
export type RiskBreakdown = Readonly<Record<RiskPart, number | null>>;

export interface FireResult {
  readonly forestRatio1km: number | null;
  readonly forestNearEdge: boolean | null;
  readonly forestContact: boolean;
  readonly exitForestRatio: number | null;
  readonly fires10yCount: number | null;
  readonly historyStart: string;
  readonly historyCutoff: string;
  readonly riskScore: number | null;
  readonly riskClass: RiskClass | null;
  readonly riskBreakdown: RiskBreakdown | null;
  readonly computedAt: Date;
}

/** Yerleşimin il ve ilçe içindeki sırası (1 en riskli) ve ilin puan dağılımı. */
export interface RiskStanding {
  readonly provinceRank: number;
  readonly provinceTotal: number;
  readonly districtRank: number;
  readonly districtTotal: number;
  readonly binPoints: number;
  readonly distribution: readonly number[];
}

export interface NearbySettlement {
  readonly settlement: SettlementPoint;
  readonly provinceSlug: string;
  readonly distanceM: number;
}

export type FireDetections = FeatureCollection<Point, { readonly date: string }>;

export interface SettlementDetail {
  readonly settlement: SettlementIdentity;
  readonly status: AssessmentStatus;
  readonly access: AccessResult | null;
  readonly fire: FireResult | null;
  readonly nearbyFires: FireDetections | null;
  readonly standing: RiskStanding | null;
  readonly nearby: readonly NearbySettlement[];
}

/** Haritanın çevre bilgisi: yakındaki yerleşimler ve yollar. */
export interface Surroundings {
  readonly settlements: readonly NearbySettlement[];
  readonly roads: FeatureCollection<Geometry>;
}

export function hasSingleExit(access: AccessResult | null): boolean {
  return access?.nodeDisjointExits === 1;
}

/** Kapanınca yerleşimi kesen kavşak ya da yol haritada gösterilebiliyor mu. */
export function hasCriticalPoints(access: AccessResult | null): boolean {
  return hasSingleExit(access) && Boolean(access?.criticalNodes ?? access?.criticalEdges);
}

export interface CriticalPoint {
  readonly distanceM: number;
  readonly bearingDeg: number;
}

const METERS_PER_DEGREE = 111_195;

/** Kapanınca yerleşimi kesen kavşakların yerleşime göre yeri, yakından uzağa. */
export function criticalPoints({ settlement, access }: SettlementDetail): CriticalPoint[] {
  const nodes = hasSingleExit(access) ? access?.criticalNodes : null;
  const positions = nodes?.type === "Point" ? [nodes.coordinates] : (nodes?.coordinates ?? []);
  return positions
    .map(([lon = 0, lat = 0]) => {
      const north = (lat - settlement.lat) * METERS_PER_DEGREE;
      const east =
        (lon - settlement.lon) * METERS_PER_DEGREE * Math.cos((settlement.lat * Math.PI) / 180);
      return {
        distanceM: Math.hypot(north, east),
        bearingDeg: ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360,
      };
    })
    .sort((a, b) => a.distanceM - b.distanceM);
}

/** Kapanınca yerleşimi kesen yol parçalarının toplam uzunluğu; yalnız kavşak kesiyorsa 0. */
export function criticalLengthM(access: AccessResult | null): number {
  const edges = hasSingleExit(access) ? access?.criticalEdges : null;
  const lines = edges?.type === "LineString" ? [edges.coordinates] : (edges?.coordinates ?? []);
  return lines.reduce(
    (total, line) =>
      total + line.reduce((sum, point, i) => sum + distanceM(line[i - 1] ?? point, point), 0),
    0,
  );
}

/** Yol ya da yangın sonucunun en son hesaplandığı an. */
export function calculatedAt({ access, fire }: SettlementDetail): Date | null {
  const times = [access, fire].flatMap((result) => (result ? [result.computedAt.getTime()] : []));
  return times.length > 0 ? new Date(Math.max(...times)) : null;
}

/** Bundan kısa ortak kesim (yerleşimin içindeki sokak) söylenmeye değmez. */
const SHARED_MIN_M = 100;

export function sharesRoad(exit: ExitRoute): boolean {
  return exit.sharedWith.length > 0 && exit.sharedLengthM > SHARED_MIN_M;
}

const TRACK_WARNING_MIN = 0.2;

/** Yolun kayda değer bölümü stabilize ya da toprak. */
export function hasRoughRoad(exit: ExitRoute): boolean {
  return exit.trackRatio !== null && exit.trackRatio >= TRACK_WARNING_MIN;
}

/** Bütün çıkışlar bu açının içinde kalıyorsa aynı yöne gidiyor sayılır. */
const SAME_DIRECTION_DEG = 60;

/** Çıkışların hepsi aynı yöndeyse o yönün açısı (derece), değilse `null`. */
export function commonBearing(exits: readonly ExitRoute[]): number | null {
  const bearings = exits
    .map((exit) => exit.bearingDeg)
    .filter((bearing) => bearing !== null)
    .sort((a, b) => a - b);
  const [first] = bearings;
  if (first === undefined || bearings.length < 2 || bearings.length < exits.length) {
    return null;
  }
  // En geniş boşluğun dışında kalan yay, bütün yönleri içeren en dar yaydır.
  let widest = { gap: -1, start: first };
  bearings.forEach((bearing, index) => {
    const next = bearings[index + 1] ?? first + 360;
    if (next - bearing > widest.gap) {
      widest = { gap: next - bearing, start: next % 360 };
    }
  });
  const arc = 360 - widest.gap;
  return arc <= SAME_DIRECTION_DEG ? (widest.start + arc / 2) % 360 : null;
}

/** İki yol bundan yakın gidiyorsa aynı yolun şeritleri sayılır. */
const SAME_ROAD_M = 30;
const SAME_ROAD_MIN_SHARE = 0.8;

/**
 * Baştan sona yan yana giden çıkışların kümeleri. Bölünmüş yolun iki yönü kavşak paylaşmadığı için
 * iki çıkış sayılır, ama aynı yangında birlikte kapanabilir.
 */
export function sideBySide(exits: readonly ExitRoute[]): number[][] {
  const groups: ExitRoute[][] = [];
  for (const exit of exits) {
    const near = groups.filter((group) => group.some((other) => runTogether(exit, other)));
    for (const group of near) {
      groups.splice(groups.indexOf(group), 1);
    }
    groups.push([...near.flat(), exit]);
  }
  return groups.filter((group) => group.length > 1).map((group) => group.map((e) => e.number));
}

function runTogether(a: ExitRoute, b: ExitRoute): boolean {
  const [first, second] = [a, b].map(({ geometry }) =>
    geometry.type === "LineString" ? geometry.coordinates : geometry.coordinates.flat(),
  ) as [Position[], Position[]];
  return follows(first, second) || follows(second, first);
}

/** `line` noktalarının çoğu `other` çizgisine yakın mı. */
function follows(line: readonly Position[], other: readonly Position[]): boolean {
  const near = line.filter((point) =>
    other.some((end, i) => i > 0 && segmentDistance(point, other[i - 1] ?? end, end) < SAME_ROAD_M),
  );
  return near.length / line.length >= SAME_ROAD_MIN_SHARE;
}

/** Noktanın doğru parçasına uzaklığı (metre); birkaç kilometrede düzlem varsayımı yeter. */
function segmentDistance(point: Position, start: Position, end: Position): number {
  const perLon = METERS_PER_DEGREE * Math.cos(((point[1] ?? 0) * Math.PI) / 180);
  const local = ([lon = 0, lat = 0]: Position): [number, number] => [
    (lon - (point[0] ?? 0)) * perLon,
    (lat - (point[1] ?? 0)) * METERS_PER_DEGREE,
  ];
  const [ax, ay] = local(start);
  const [bx, by] = local(end);
  const [dx, dy] = [bx - ax, by - ay];
  const along = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(ax + along * dx, ay + along * dy);
}

export type Doubt =
  | "location"
  | "no-road-data"
  | "far-from-road"
  | "roads-unmapped"
  | "nearest-junction"
  | "approximate-population";

export function startsAway(exit: ExitRoute): boolean {
  return exit.gapM > FAR_FROM_ROAD_M;
}

/** Çizginin yerleşimden bu kadar uzakta başlaması, aradaki yolun haritada olmadığını gösterir. */
const FAR_FROM_ROAD_M = 100;

/** Sonuca kuşkuyla bakmak için nedenler; aynı kuşkuyu iki kez söylemez. */
export function doubtsAbout({ settlement, access }: SettlementDetail): Doubt[] {
  const doubts: Doubt[] = [];
  if (access?.locationDoubt) {
    doubts.push("location");
  } else if (access?.nodeDisjointExits === 0) {
    doubts.push("no-road-data");
  } else if (access && access.exits.some(startsAway)) {
    doubts.push("far-from-road");
  } else if (access?.roadsUnmapped) {
    doubts.push("roads-unmapped");
  } else if (hasSingleExit(access) && !hasCriticalPoints(access)) {
    doubts.push("nearest-junction");
  }
  if (settlement.approximateMatch && settlement.population !== null) {
    doubts.push("approximate-population");
  }
  return doubts;
}

/**
 * Bölümlerin tam sayı puanları. Toplam, ekrandaki puana (aşağı yuvarlanmış) eşit çıkar: kesirleri
 * en büyük olan bölümler birer puan yukarı yuvarlanır.
 */
export function wholePoints(breakdown: RiskBreakdown, total: number): Record<RiskPart, number> {
  const parts = RISK_PARTS.map((part) => {
    const value = breakdown[part] ?? 0;
    return { part, whole: Math.floor(value), fraction: value % 1 };
  });
  let missing = total - parts.reduce((sum, { whole }) => sum + whole, 0);
  for (const entry of [...parts].sort((a, b) => b.fraction - a.fraction)) {
    if (missing <= 0) {
      break;
    }
    entry.whole += 1;
    missing -= 1;
  }
  return Object.fromEntries(parts.map(({ part, whole }) => [part, whole])) as Record<
    RiskPart,
    number
  >;
}

export interface FireYear {
  readonly year: number;
  readonly points: number;
  /** Nokta görülen ayrı gün sayısı. */
  readonly days: number;
  /** Dönem yılın ortasında başlıyor ya da bitiyor. */
  readonly partial: boolean;
}

/** Dönemin bütün yılları, yangın görülmeyenler dahil. */
export function firesByYear({ fire, nearbyFires }: SettlementDetail): FireYear[] {
  if (!fire) {
    return [];
  }
  const dates = (nearbyFires?.features ?? []).map((feature) => feature.properties.date);
  const firstYear = Number(fire.historyStart.slice(0, 4));
  const lastYear = Number(fire.historyCutoff.slice(0, 4));
  return Array.from({ length: lastYear - firstYear + 1 }, (_, index) => {
    const year = firstYear + index;
    const own = dates.filter((date) => date.startsWith(`${year}-`));
    return {
      year,
      points: own.length,
      days: new Set(own).size,
      partial:
        (year === firstYear && !fire.historyStart.endsWith("-01-01")) ||
        (year === lastYear && !fire.historyCutoff.endsWith("-12-31")),
    };
  });
}
