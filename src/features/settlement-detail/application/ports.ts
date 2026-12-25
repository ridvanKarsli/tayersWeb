import type { Loaded } from "@/shared/lib/result";
import type { SettlementDetail, Surroundings } from "../domain/settlementDetail";

export interface SettlementDetailRepository {
  load(province: string, district: string, name: string): Promise<Loaded<SettlementDetail>>;
  loadSurroundings(province: string, district: string, name: string): Promise<Loaded<Surroundings>>;
}
