import { z } from "zod";
import { RISK_CLASSES } from "@/shared/assessment/assessment";
import type { ApiClient } from "@/shared/http/apiClient";
import { countSchema, instantSchema } from "@/shared/http/schemas";
import type { MethodRepository } from "../application/ports";

const RulesDto = z.object({
  classes: z
    .array(z.object({ name: z.enum(RISK_CLASSES), min: z.number(), max: z.number() }))
    .min(1),
  exitPoints: z.array(z.number()).min(1),
  exitForestMax: z.number(),
  capacityMax: z.number(),
  surroundingsMax: z.number(),
  historyMax: z.number(),
  historySaturation: z.number(),
  historyYears: z.number(),
  historyRadiusM: z.number(),
  exitCorridorM: z.number(),
  maxCountedExits: z.number(),
  openArea: z.object({
    minDistanceM: z.number(),
    forestRadiusM: z.number(),
    maxForestRatio: z.number(),
    relaxedMaxForestRatio: z.number(),
  }),
  forestContact: z.object({
    edgeDistanceM: z.number(),
    radiusM: z.number(),
    minRatio: z.number(),
  }),
  requiredExits: z
    .array(z.object({ maxHouseholds: z.number().nullable(), exits: z.number() }))
    .min(1),
});

const DatesDto = z.object({
  resultsAt: instantSchema.nullable(),
  roadsAt: instantSchema.nullable(),
  firesUntil: z.iso.date().nullable(),
  populationYear: z.number().int().nullable(),
  registeredPlaces: countSchema.nullable(),
});

export function createHttpMethodRepository(api: ApiClient): MethodRepository {
  return {
    loadRiskRules: () => api.get("/api/v1/risk-rules", RulesDto),
    loadDataDates: () => api.get("/api/v1/data-dates", DatesDto),
  };
}
