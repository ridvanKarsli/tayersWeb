import type { LoadFailure } from "@/shared/lib/result";
import type { SystemStatus } from "../domain/systemStatus";

const SOURCE_NAMES: Readonly<Record<string, string>> = {
  osm: "OpenStreetMap",
  tuik: "TÜİK nüfus kaydı",
  tuik_hanehalki: "TÜİK hane büyüklüğü",
  worldcover: "ESA WorldCover",
  corine: "CORINE arazi örtüsü",
  copernicus_dem: "Copernicus yükseklik modeli",
  firms: "NASA FIRMS",
  geoboundaries: "geoBoundaries",
};

/** Bilinmeyen kaynak kodu olduğu gibi gösterilir. */
export function describeSource(source: string): string {
  return SOURCE_NAMES[source] ?? source;
}

export function summarize(status: SystemStatus): string {
  return status.dataLoaded
    ? `${status.dataSources.length} veri kaynağı yerel arşivde.`
    : "Veri arşivi boş: henüz hiçbir kaynak indirilmedi.";
}

export function describeFailure(failure: LoadFailure): string {
  return failure === "invalid-response"
    ? "Sunucudan beklenmeyen bir yanıt geldi."
    : "Sunucuya şu an ulaşılamıyor.";
}
