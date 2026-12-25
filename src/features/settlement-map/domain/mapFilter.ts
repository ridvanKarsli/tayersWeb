import {
  EXIT_BUCKETS,
  exitBucket,
  RISK_GROUPS,
  type ExitBucket,
  type RiskGroup,
} from "@/shared/assessment/assessment";
import { riskGroupOf, type SettlementPoint } from "@/shared/assessment/settlement";
import { countBy, LIST_ORDERS, type ListOrder, type ProvinceMap } from "./provinceMap";

/** İl haritasının süzgeci ve sayfa adresindeki karşılığı (`?ilce=datca&risk=yuksek.cok-yuksek`). */

export interface MapFilter {
  readonly districtSlug: string | null;
  readonly riskGroups: ReadonlySet<RiskGroup>;
  readonly exitBuckets: ReadonlySet<ExitBucket>;
  /** Köy ya da mahalle kaydı olmayan mezra ve yaylalar da gösterilsin mi. */
  readonly hamlets: boolean;
}

export const NO_FILTER: MapFilter = {
  districtSlug: null,
  riskGroups: new Set(RISK_GROUPS),
  exitBuckets: new Set(EXIT_BUCKETS),
  hamlets: false,
};

export function isFiltered(filter: MapFilter): boolean {
  return (
    filter.districtSlug !== null ||
    filter.riskGroups.size !== RISK_GROUPS.length ||
    filter.exitBuckets.size !== EXIT_BUCKETS.length
  );
}

export function matchesFilter(point: SettlementPoint, filter: MapFilter): boolean {
  return (
    (filter.hamlets || point.kind !== "HAMLET") &&
    (filter.districtSlug === null || point.districtSlug === filter.districtSlug) &&
    filter.riskGroups.has(riskGroupOf(point)) &&
    filter.exitBuckets.has(exitBucket(point.nodeDisjointExits))
  );
}

export interface FilterCounts {
  readonly risk: ReadonlyMap<RiskGroup, number>;
  readonly exits: ReadonlyMap<ExitBucket, number>;
}

/**
 * Seçeneklerin yanındaki sayılar: öteki süzgeçler uygulanınca o seçenekte kaç yerleşim var. Bir
 * seçeneği açmanın haritaya kaç nokta ekleyeceğini gösterir.
 */
export function filterCounts(points: readonly SettlementPoint[], filter: MapFilter): FilterCounts {
  const matching = (open: Partial<MapFilter>): SettlementPoint[] =>
    points.filter((point) => matchesFilter(point, { ...filter, ...open }));
  return {
    risk: countBy(matching({ riskGroups: NO_FILTER.riskGroups }), riskGroupOf),
    exits: countBy(matching({ exitBuckets: NO_FILTER.exitBuckets }), (point) =>
      exitBucket(point.nodeDisjointExits),
    ),
  };
}

/** Kümeye ekler ya da çıkarır. */
export function toggled<T>(set: ReadonlySet<T>, value: T): ReadonlySet<T> {
  const next = new Set(set);
  if (!next.delete(value)) {
    next.add(value);
  }
  return next;
}

const RISK_CODES: Readonly<Record<RiskGroup, string>> = {
  Düşük: "dusuk",
  Orta: "orta",
  Yüksek: "yuksek",
  "Çok yüksek": "cok-yuksek",
  none: "puansiz",
};

const EXIT_CODES: Readonly<Record<ExitBucket, string>> = {
  "1": "1",
  "2": "2",
  "3+": "3",
  none: "yok",
};

const ORDER_CODES: Readonly<Record<ListOrder, string>> = {
  risk: "risk",
  population: "nufus",
  name: "ad",
};

/** Sayfanın paylaşılabilir durumu: süzgeç, seçili yerleşim ve listenin sırası. */
export interface MapView {
  readonly filter: MapFilter;
  readonly selectedId: number | null;
  readonly order: ListOrder;
}

type Params = Pick<URLSearchParams, "get">;

export function viewFromParams(params: Params, map: ProvinceMap): MapView {
  const district = params.get("ilce");
  const place = params.get("yer");
  return {
    filter: {
      districtSlug: map.districts.some((d) => d.slug === district) ? district : null,
      riskGroups: decode(params.get("risk"), RISK_GROUPS, RISK_CODES),
      exitBuckets: decode(params.get("cikis"), EXIT_BUCKETS, EXIT_CODES),
      hamlets: params.get("mezra") === "1",
    },
    selectedId: map.settlements.find((point) => addressOf(point) === place)?.id ?? null,
    order: LIST_ORDERS.find((order) => ORDER_CODES[order] === params.get("sira")) ?? "risk",
  };
}

export function viewToParams(view: MapView, map: ProvinceMap): URLSearchParams {
  const { filter, selectedId } = view;
  const params = new URLSearchParams();
  const selected = map.settlements.find((point) => point.id === selectedId);
  if (filter.districtSlug) {
    params.set("ilce", filter.districtSlug);
  }
  if (filter.riskGroups.size < RISK_GROUPS.length) {
    params.set("risk", encode(filter.riskGroups, RISK_GROUPS, RISK_CODES));
  }
  if (filter.exitBuckets.size < EXIT_BUCKETS.length) {
    params.set("cikis", encode(filter.exitBuckets, EXIT_BUCKETS, EXIT_CODES));
  }
  if (filter.hamlets) {
    params.set("mezra", "1");
  }
  if (view.order !== "risk") {
    params.set("sira", ORDER_CODES[view.order]);
  }
  if (selected) {
    params.set("yer", addressOf(selected));
  }
  return params;
}

function addressOf(point: SettlementPoint): string {
  return `${point.districtSlug}.${point.slug}`;
}

function encode<K extends string>(
  chosen: ReadonlySet<K>,
  all: readonly K[],
  codes: Readonly<Record<K, string>>,
): string {
  return all
    .filter((key) => chosen.has(key))
    .map((key) => codes[key])
    .join(".");
}

/** Adreste süzgeç yoksa hepsi seçilidir; tanınmayan kod yok sayılır. */
function decode<K extends string>(
  value: string | null,
  all: readonly K[],
  codes: Readonly<Record<K, string>>,
): ReadonlySet<K> {
  if (value === null) {
    return new Set(all);
  }
  const wanted = new Set(value.split("."));
  return new Set(all.filter((key) => wanted.has(codes[key])));
}
