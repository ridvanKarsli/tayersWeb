import type { Loaded } from "@/shared/lib/result";
import type { ProvinceBoundary, ProvinceOverview } from "../domain/overview";

export interface OverviewRepository {
  loadOverview(): Promise<Loaded<readonly ProvinceOverview[]>>;
  /** Sınırlar ayrı okunur: harita onları sayfadan sonra yükler. */
  loadBoundaries(): Promise<Loaded<readonly ProvinceBoundary[]>>;
}
