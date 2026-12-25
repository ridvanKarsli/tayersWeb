import type { LineString, MultiLineString, MultiPoint, Point } from "geojson";
import { z } from "zod";
import {
  ASSESSMENT_STATUSES,
  RISK_CLASSES,
  SETTLEMENT_KINDS,
} from "@/shared/assessment/assessment";
import type { ApiClient } from "@/shared/http/apiClient";
import {
  areaSchema,
  countSchema,
  featureCollectionSchema,
  geometrySchema,
  instantSchema,
  settlementPointSchema,
} from "@/shared/http/schemas";
import type { SettlementDetailRepository } from "../application/ports";
import type { FireDetections } from "../domain/settlementDetail";

const Ratio = z.number().min(0).max(1);
const Points = z.number().min(0);
const Line = geometrySchema<LineString | MultiLineString>("LineString", "MultiLineString");

const Exit = z.object({
  number: z.number().int().positive(),
  lengthM: z.number().nonnegative(),
  forestRatio: Ratio.nullable(),
  trackRatio: Ratio.nullable(),
  bearingDeg: z.number().nullable(),
  passesBy: z.array(z.string()),
  endsNear: z.string().nullable(),
  sharedLengthM: z.number().nonnegative(),
  sharedWith: z.array(z.number().int()),
  gapM: z.number().nonnegative(),
  geometry: Line,
  trackGeometry: Line.nullable(),
});

const Fires = z
  .object({
    type: z.literal("FeatureCollection"),
    features: z.array(
      z.object({
        type: z.literal("Feature"),
        geometry: geometrySchema<Point>("Point"),
        properties: z.object({ date: z.iso.date() }),
      }),
    ),
  })
  .transform((value): FireDetections => value);

const Neighbor = z.object({
  settlement: settlementPointSchema,
  provinceSlug: z.string().min(1),
  distanceM: z.number().nonnegative(),
});

const DetailDto = z.object({
  settlement: z.object({
    id: z.number().int(),
    name: z.string().min(1),
    kind: z.enum(SETTLEMENT_KINDS),
    slug: z.string().min(1),
    provinceName: z.string().min(1),
    provinceSlug: z.string().min(1),
    districtName: z.string().min(1),
    districtSlug: z.string().min(1),
    approximateMatch: z.boolean(),
    population: countSchema.nullable(),
    households: countSchema.nullable(),
    lon: z.number(),
    lat: z.number(),
    footprint: areaSchema.nullable(),
  }),
  status: z.enum(ASSESSMENT_STATUSES),
  access: z
    .object({
      nodeDisjointExits: countSchema.nullable(),
      edgeDisjointExits: countSchema.nullable(),
      covaRequiredExits: countSchema.nullable(),
      covaDeficit: z.boolean().nullable(),
      exits: z.array(Exit),
      criticalNodes: geometrySchema<MultiPoint | Point>("MultiPoint", "Point").nullable(),
      criticalEdges: Line.nullable(),
      computedAt: instantSchema,
      locationDoubt: z.boolean(),
      roadsUnmapped: z.boolean(),
    })
    .nullable(),
  fire: z
    .object({
      forestRatio1km: z.number().nullable(),
      forestNearEdge: z.boolean().nullable(),
      forestContact: z.boolean(),
      exitForestRatio: z.number().nullable(),
      fires10yCount: countSchema.nullable(),
      historyStart: z.iso.date(),
      historyCutoff: z.iso.date(),
      riskScore: z.number().nullable(),
      riskClass: z.enum(RISK_CLASSES).nullable(),
      riskBreakdown: z
        .object({
          exits: Points,
          exitForest: Points.nullable(),
          capacity: Points.nullable(),
          surroundings: Points.nullable(),
          history: Points.nullable(),
        })
        .nullable(),
      computedAt: instantSchema,
    })
    .nullable(),
  nearbyFires: Fires.nullable(),
  standing: z
    .object({
      provinceRank: countSchema,
      provinceTotal: countSchema,
      districtRank: countSchema,
      districtTotal: countSchema,
      binPoints: z.number().positive(),
      distribution: z.array(countSchema),
    })
    .nullable(),
  nearby: z.array(Neighbor),
});

const SurroundingsDto = z.object({
  settlements: z.array(Neighbor),
  roads: featureCollectionSchema,
});

export function createHttpSettlementDetailRepository(api: ApiClient): SettlementDetailRepository {
  const path = (...parts: string[]): string =>
    `/api/v1/settlements/${parts.map(encodeURIComponent).join("/")}`;
  return {
    load: (province, district, name) => api.get(path(province, district, name), DetailDto),
    loadSurroundings: (province, district, name) =>
      api.get(`${path(province, district, name)}/surroundings`, SurroundingsDto),
  };
}
