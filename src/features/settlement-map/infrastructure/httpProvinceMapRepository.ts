import { z } from "zod";
import type { ApiClient } from "@/shared/http/apiClient";
import {
  areaSchema,
  boundsSchema,
  countSchema,
  instantSchema,
  pointSchema,
  settlementPointSchema,
} from "@/shared/http/schemas";
import { ok } from "@/shared/lib/result";
import { byName } from "@/shared/lib/turkish";
import type { ProvinceMapRepository } from "../application/ports";

const Name = z.object({ name: z.string().min(1), slug: z.string().min(1) });
const Area = Name.extend({ labelPoint: pointSchema, boundary: areaSchema });

const MapDto = z.object({
  province: Name.extend({ settlementCount: countSchema, bounds: boundsSchema }),
  updatedAt: instantSchema.nullable(),
  districts: z.array(Name).transform((districts) => districts.toSorted(byName)),
  settlements: z.array(settlementPointSchema),
});

/** Aynı yanıtın sınır taşıyan kısmı; harita altlığı ayrı adresten yüklenir. */
const BoundariesDto = z.object({
  province: Name,
  boundary: areaSchema,
  districts: z.array(Area),
});

export function createHttpProvinceMapRepository(api: ApiClient): ProvinceMapRepository {
  return {
    loadProvinceMap: (slug) => api.get(`${provincePath(slug)}/map`, MapDto),
    async loadLand(slug) {
      const [own, neighbors] = await Promise.all([
        api.get(`${provincePath(slug)}/map`, BoundariesDto),
        api.get(`${provincePath(slug)}/neighbors`, z.array(Area)),
      ]);
      if (!own.ok) {
        return own;
      }
      if (!neighbors.ok) {
        return neighbors;
      }
      const { province, boundary, districts } = own.value;
      return ok({ province: { ...province, boundary }, districts, neighbors: neighbors.value });
    },
  };
}

function provincePath(slug: string): string {
  return `/api/v1/provinces/${encodeURIComponent(slug)}`;
}

export function mainRoadsPath(slug: string): string {
  return `${provincePath(slug)}/roads`;
}
