import type { Loaded } from "@/shared/lib/result";
import type { SystemStatus } from "../domain/systemStatus";

export interface SystemStatusRepository {
  fetchStatus(): Promise<Loaded<SystemStatus>>;
}
