import type { FeatureCollection, Geometry, MultiPolygon, Polygon } from "geojson";
import { z } from "zod";
import {
  ASSESSMENT_STATUSES,
  RISK_CLASSES,
  SETTLEMENT_KINDS,
} from "@/shared/assessment/assessment";

/** Birden çok yanıtta geçen parçaların şemaları. */

/** Geometri yalnızca türüyle doğrulanır; koordinatları harita kütüphanesi okur. */
export function geometrySchema<T extends Geometry>(...types: [T["type"], ...T["type"][]]) {
  return z
    .object({ type: z.enum(types) })
    .loose()
    .transform((value) => value as unknown as T);
}

export const areaSchema = geometrySchema<Polygon | MultiPolygon>("Polygon", "MultiPolygon");

export const featureCollectionSchema = z
  .object({ type: z.literal("FeatureCollection"), features: z.array(z.unknown()) })
  .transform((value) => value as unknown as FeatureCollection);

export const instantSchema = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

export const pointSchema = z.object({ lon: z.number(), lat: z.number() });

export const boundsSchema = z.object({
  west: z.number(),
  south: z.number(),
  east: z.number(),
  north: z.number(),
});

export const countSchema = z.number().int().nonnegative();

export const settlementPointSchema = z.object({
  id: z.number().int(),
  name: z.string().min(1),
  kind: z.enum(SETTLEMENT_KINDS),
  slug: z.string().min(1),
  districtName: z.string().min(1),
  districtSlug: z.string().min(1),
  lon: z.number(),
  lat: z.number(),
  population: countSchema.nullable(),
  nodeDisjointExits: countSchema.nullable(),
  riskScore: z.number().nullable(),
  riskClass: z.enum(RISK_CLASSES).nullable(),
  status: z.enum(ASSESSMENT_STATUSES),
});
