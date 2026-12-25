import { ok, type Loaded } from "@/shared/lib/result";
import { isSearchable, type Place } from "../domain/place";
import type { PlaceRepository } from "./ports";

/** Adı metne uyan yerler; aranamayacak kadar kısa metin için sunucuya gidilmez. */
export async function searchPlaces(
  repository: PlaceRepository,
  query: string,
  signal?: AbortSignal,
): Promise<Loaded<readonly Place[]>> {
  return isSearchable(query) ? repository.search(query.trim(), signal) : ok([]);
}
