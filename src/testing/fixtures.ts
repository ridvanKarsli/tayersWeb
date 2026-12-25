import type { FeatureCollection } from "geojson";
import type { SettlementDetail } from "@/features/settlement-detail";
import type { ProvinceMap } from "@/features/settlement-map";
import type { ProvinceOverview } from "@/features/turkey-overview";
import type { RiskRules } from "@/shared/assessment/riskRules";
import type { SettlementPoint } from "@/shared/assessment/settlement";
import { createApiClient, type ApiClient } from "@/shared/http/apiClient";
import type { LandAreas } from "@/shared/map/land";
import type { MapTiles } from "@/shared/map/tileTypes";

export function point(overrides: Partial<SettlementPoint> = {}): SettlementPoint {
  return {
    id: 1,
    name: "Mesudiye",
    kind: "NEIGHBORHOOD",
    slug: "mesudiye",
    districtName: "Datça",
    districtSlug: "datca",
    lon: 27.57,
    lat: 36.7,
    population: 991,
    nodeDisjointExits: 2,
    riskScore: 53.61,
    riskClass: "Yüksek",
    status: "SCORED",
    ...overrides,
  };
}

export function provinceMap(settlements: readonly SettlementPoint[] = [point()]): ProvinceMap {
  return {
    province: {
      name: "Muğla",
      slug: "mugla",
      settlementCount: settlements.filter(({ kind }) => kind !== "HAMLET").length,
      bounds: { west: 27.2, south: 36.3, east: 29.7, north: 37.6 },
    },
    updatedAt: new Date("2026-11-05T09:00:00Z"),
    districts: [
      { name: "Bodrum", slug: "bodrum" },
      { name: "Datça", slug: "datca" },
    ],
    settlements,
  };
}

export function square(west: number, south: number) {
  return {
    type: "Polygon" as const,
    coordinates: [
      [
        [west, south],
        [west + 1, south],
        [west + 1, south + 1],
        [west, south],
      ],
    ],
  };
}

export function landAreas(): LandAreas {
  const area = (name: string, slug: string, west: number) => ({
    name,
    slug,
    labelPoint: { lon: west + 0.5, lat: 36.5 },
    boundary: square(west, 36),
  });
  return {
    province: { name: "Muğla", slug: "mugla", boundary: square(27, 36) },
    districts: [area("Datça", "datca", 27)],
    neighbors: [area("Aydın", "aydin", 28)],
  };
}

export function riskRules(): RiskRules {
  return {
    classes: [
      { name: "Düşük", min: 0, max: 20 },
      { name: "Orta", min: 20, max: 40 },
      { name: "Yüksek", min: 40, max: 65 },
      { name: "Çok yüksek", min: 65, max: 100 },
    ],
    exitPoints: [55, 45, 28, 15, 7],
    exitForestMax: 25,
    capacityMax: 10,
    surroundingsMax: 5,
    historyMax: 5,
    historySaturation: 100,
    historyYears: 10,
    historyRadiusM: 5000,
    exitCorridorM: 5000,
    maxCountedExits: 10,
    openArea: {
      minDistanceM: 2000,
      forestRadiusM: 500,
      maxForestRatio: 0.1,
      relaxedMaxForestRatio: 0.2,
    },
    forestContact: { edgeDistanceM: 200, radiusM: 1000, minRatio: 0.3 },
    requiredExits: [
      { maxHouseholds: 50, exits: 1 },
      { maxHouseholds: 300, exits: 2 },
      { maxHouseholds: 600, exits: 3 },
      { maxHouseholds: null, exits: 4 },
    ],
  };
}

type Access = NonNullable<SettlementDetail["access"]>;
type Exit = Access["exits"][number];

export function exitRoute(overrides: Partial<Exit> = {}): Exit {
  return {
    number: 1,
    lengthM: 9370,
    forestRatio: 0.42,
    trackRatio: 0.03,
    bearingDeg: 245,
    passesBy: [],
    endsNear: "Yaka",
    sharedLengthM: 0,
    sharedWith: [],
    gapM: 0,
    geometry: {
      type: "LineString",
      coordinates: [
        [27.57, 36.7],
        [27.5, 36.67],
      ],
    },
    trackGeometry: null,
    ...overrides,
  };
}

export function access(overrides: Partial<Access> = {}): Access {
  return {
    nodeDisjointExits: 2,
    edgeDisjointExits: 2,
    covaRequiredExits: 3,
    covaDeficit: true,
    exits: [
      exitRoute(),
      exitRoute({ number: 2, lengthM: 11_669, forestRatio: 0.54, bearingDeg: 267 }),
    ],
    criticalNodes: null,
    criticalEdges: null,
    computedAt: new Date("2026-11-04T18:00:00Z"),
    locationDoubt: false,
    roadsUnmapped: false,
    ...overrides,
  };
}

export function singleExitAccess(overrides: Partial<Access> = {}): Access {
  return access({
    nodeDisjointExits: 1,
    edgeDisjointExits: 1,
    exits: [exitRoute()],
    criticalNodes: { type: "MultiPoint", coordinates: [[27.55, 36.69]] },
    ...overrides,
  });
}

export function settlementDetail(overrides: Partial<SettlementDetail> = {}): SettlementDetail {
  return {
    settlement: {
      id: 1,
      name: "Mesudiye",
      kind: "NEIGHBORHOOD",
      slug: "mesudiye",
      provinceName: "Muğla",
      provinceSlug: "mugla",
      districtName: "Datça",
      districtSlug: "datca",
      approximateMatch: false,
      population: 991,
      households: 366,
      lon: 27.57,
      lat: 36.7,
      footprint: square(27.5, 36.6),
    },
    status: "SCORED",
    access: access(),
    fire: {
      forestRatio1km: 0.69,
      forestNearEdge: true,
      forestContact: true,
      exitForestRatio: 0.42,
      fires10yCount: 3,
      historyStart: "2016-11-05",
      historyCutoff: "2026-11-05",
      riskScore: 53.61,
      riskClass: "Yüksek",
      riskBreakdown: {
        exits: 28,
        exitForest: 10.44,
        capacity: 10,
        surroundings: 3.47,
        history: 1.7,
      },
      computedAt: new Date("2026-11-05T09:00:00Z"),
    },
    nearbyFires: {
      type: "FeatureCollection",
      features: ["2022-07-13", "2022-07-13", "2022-07-14"].map((date) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [27.6, 36.7] },
        properties: { date },
      })),
    },
    standing: {
      provinceRank: 61,
      provinceTotal: 487,
      districtRank: 1,
      districtTotal: 12,
      binPoints: 5,
      distribution: Array.from({ length: 20 }, (_, index) => 20 - index),
    },
    nearby: [
      {
        settlement: point({
          id: 2,
          name: "Sındı",
          slug: "sindi",
          riskScore: null,
          riskClass: null,
        }),
        provinceSlug: "mugla",
        distanceM: 5272,
      },
    ],
    ...overrides,
  };
}

export function provinceOverview(overrides: Partial<ProvinceOverview> = {}): ProvinceOverview {
  return {
    name: "Muğla",
    slug: "mugla",
    settlementCount: 100,
    hamletCount: 5,
    singleExit: 12,
    singleExitNearForest: 9,
    notEvaluated: 2,
    risk: { low: 30, medium: 20, high: 20, veryHigh: 4 },
    peopleAtHighRisk: 5000,
    labelPoint: { lon: 28.3, lat: 37.1 },
    ...overrides,
  };
}

export const NO_FEATURES: FeatureCollection = { type: "FeatureCollection", features: [] };

export function mapTiles(): MapTiles {
  const set = (name: string, maxZoom: number) => ({
    name,
    version: `${name}-v1`,
    minZoom: 6,
    maxZoom,
    bounds: [25.6, 35.8, 44.9, 42.2] as const,
  });
  return { vegetation: set("orman", 13), relief: set("arazi", 12), water: set("su", 13) };
}

/** Verilen adreslere hazır yanıt döndüren istemci; adres listede yoksa 404. */
export function stubApi(bodies: Readonly<Record<string, unknown>>): ApiClient {
  return createApiClient({
    baseUrl: "",
    fetchImpl: (url) =>
      Promise.resolve(
        url in bodies ? Response.json(bodies[url]) : new Response(null, { status: 404 }),
      ),
  });
}
