import type { RiskRules } from "@/shared/assessment/riskRules";
import type { Loaded } from "@/shared/lib/result";
import type { DataDates } from "../domain/dataDates";

export interface MethodRepository {
  loadRiskRules(): Promise<Loaded<RiskRules>>;
  loadDataDates(): Promise<Loaded<DataDates>>;
}
