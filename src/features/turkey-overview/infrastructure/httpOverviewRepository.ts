import { z } from "zod";
import type { ApiClient } from "@/shared/http/apiClient";
import { areaSchema, countSchema, pointSchema } from "@/shared/http/schemas";
import type { OverviewRepository } from "../application/ports";

const OVERVIEW_PATH = "/api/v1/provinces/overview";

const OverviewDto = z.array(
  z.object({
    name: z.string().min(1),
    slug: z.string().min(1),
    settlementCount: countSchema,
    hamletCount: countSchema,
    singleExit: countSchema,
    singleExitNearForest: countSchema,
    notEvaluated: countSchema,
    risk: z.object({
      low: countSchema,
      medium: countSchema,
      high: countSchema,
      veryHigh: countSchema,
    }),
    peopleAtHighRisk: countSchema,
    labelPoint: pointSchema,
  }),
);

const BoundariesDto = z.array(z.object({ slug: z.string().min(1), boundary: areaSchema }));

export function createHttpOverviewRepository(api: ApiClient): OverviewRepository {
  return {
    loadOverview: () => api.get(OVERVIEW_PATH, OverviewDto),
    loadBoundaries: () => api.get(OVERVIEW_PATH, BoundariesDto),
  };
}
