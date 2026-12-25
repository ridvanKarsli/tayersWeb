import type { Loaded } from "@/shared/lib/result";
import type { LandAreas } from "@/shared/map/land";
import type { ProvinceMap } from "../domain/provinceMap";

export interface ProvinceMapRepository {
  loadProvinceMap(provinceSlug: string): Promise<Loaded<ProvinceMap>>;
  /** Haritanın altlığı: ilin, ilçelerinin ve komşu illerin sınırları. */
  loadLand(provinceSlug: string): Promise<Loaded<LandAreas>>;
}
