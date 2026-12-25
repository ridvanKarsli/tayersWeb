import { z } from "zod";
import type { ApiClient } from "@/shared/http/apiClient";
import { instantSchema } from "@/shared/http/schemas";
import type { SystemStatusRepository } from "../application/ports";

const SystemStatusDto = z.object({
  schemaVersion: z.string().min(1),
  dataLoaded: z.boolean(),
  dataSources: z.array(
    z.object({
      source: z.string().min(1),
      downloadedAt: instantSchema,
      license: z.string().min(1),
    }),
  ),
  checkedAt: instantSchema,
});

export function createHttpSystemStatusRepository(api: ApiClient): SystemStatusRepository {
  return { fetchStatus: () => api.get("/api/v1/system/status", SystemStatusDto) };
}
