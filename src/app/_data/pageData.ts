import { notFound } from "next/navigation";
import { cache } from "react";
import { createHttpMethodRepository } from "@/features/method";
import { createHttpSettlementDetailRepository } from "@/features/settlement-detail";
import { createHttpProvinceMapRepository } from "@/features/settlement-map";
import { createHttpOverviewRepository } from "@/features/turkey-overview";
import { createApiClient } from "@/shared/http/apiClient";
import { RESULTS_FRESH_S } from "@/shared/config/freshness";
import { readApiBaseUrl } from "@/shared/config/serverEnv";
import type { Loaded } from "@/shared/lib/result";

/**
 * Sayfaların verisi. `cache` sayesinde başlık ve gövde aynı istekte API'ye bir kez gider; yanıtlar
 * sunucuda birkaç dakika saklanır.
 */

/** Kayıt yoksa 404 sayfası, API yanıt vermiyorsa hata sayfası (HTTP 500) açılır. */
function required<T>(loaded: Loaded<T>): T {
  if (loaded.ok) {
    return loaded.value;
  }
  if (loaded.error === "not-found") {
    notFound();
  }
  throw new Error(`Sayfa verisi yüklenemedi (${loaded.error})`);
}

export const api = () =>
  createApiClient({ baseUrl: readApiBaseUrl(), revalidateS: RESULTS_FRESH_S });

/** Yanıtları saklamaz: arama metni ziyaretçiden gelir, her biri önbellekte yer tutardı. */
export const liveApi = () => createApiClient({ baseUrl: readApiBaseUrl() });

export const getOverview = cache(async () =>
  required(await createHttpOverviewRepository(api()).loadOverview()),
);

export const getProvinceMap = cache(async (province: string) =>
  required(await createHttpProvinceMapRepository(api()).loadProvinceMap(province)),
);

export const getSettlement = cache(async (province: string, district: string, name: string) =>
  required(await createHttpSettlementDetailRepository(api()).load(province, district, name)),
);

export const getRiskRules = cache(async () =>
  required(await createHttpMethodRepository(api()).loadRiskRules()),
);

export const getDataDates = cache(async () =>
  required(await createHttpMethodRepository(api()).loadDataDates()),
);
