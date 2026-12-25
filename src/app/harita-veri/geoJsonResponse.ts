import type { FeatureCollection } from "geojson";
import { RESULTS_FRESH_S } from "@/shared/config/freshness";
import type { Loaded } from "@/shared/lib/result";

export const GEOJSON_HEADERS = {
  "content-type": "application/geo+json",
  "cache-control": `public, max-age=${RESULTS_FRESH_S}`,
};

/** Yüklenen veriyi harita katmanı olarak döndürür; tarayıcı API'nin adresini bilmez. */
export function geoJsonResponse<T>(
  loaded: Loaded<T>,
  toFeatures: (value: T) => FeatureCollection,
): Response {
  return loaded.ok
    ? new Response(JSON.stringify(toFeatures(loaded.value)), { headers: GEOJSON_HEADERS })
    : new Response(null, { status: loaded.error === "not-found" ? 404 : 502 });
}
