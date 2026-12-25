export type { SettlementDetailRepository } from "./application/ports";
export type { SettlementDetail, Surroundings } from "./domain/settlementDetail";
export { createHttpSettlementDetailRepository } from "./infrastructure/httpSettlementDetailRepository";
export { exitFeatures, surroundingFeatures } from "./ui/detailLayers";
export { pageDescription, verdict } from "./ui/detailText";
export { SettlementDetailView } from "./ui/SettlementDetailView";
