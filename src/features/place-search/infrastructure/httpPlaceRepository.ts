import { z } from "zod";
import { RISK_CLASSES } from "@/shared/assessment/assessment";
import type { ApiClient } from "@/shared/http/apiClient";
import { countSchema } from "@/shared/http/schemas";
import type { PlaceRepository } from "../application/ports";
import { PLACE_KINDS } from "../domain/place";

const PlacesDto = z.array(
  z.object({
    kind: z.enum(PLACE_KINDS),
    name: z.string().min(1),
    slug: z.string().min(1),
    provinceName: z.string().min(1),
    provinceSlug: z.string().min(1),
    districtName: z.string().nullable(),
    districtSlug: z.string().nullable(),
    population: countSchema.nullable(),
    riskClass: z.enum(RISK_CLASSES).nullable(),
  }),
);

/** `path`: sunucuda API'nin, tarayıcıda bu uygulamanın arama adresi. */
export function createHttpPlaceRepository(
  api: ApiClient,
  path = "/api/v1/places",
): PlaceRepository {
  return {
    search: (query, signal) =>
      api.get(`${path}?${new URLSearchParams({ q: query })}`, PlacesDto, signal),
  };
}
