import type { Loaded } from "@/shared/lib/result";
import type { Place } from "../domain/place";

export interface PlaceRepository {
  search(query: string, signal?: AbortSignal): Promise<Loaded<readonly Place[]>>;
}
