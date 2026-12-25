import { formatDate } from "@/shared/lib/format";

const MAP_DATA =
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap katkıda bulunanlar</a>';

/** Harita tek başına kırpılıp paylaşıldığında da sitenin adı ve hesabın günü üstünde kalır. */
export function mapAttribution(calculatedAt: Date | null): string[] {
  const site = calculatedAt ? `TAYERS, ${formatDate(calculatedAt)}` : "TAYERS";
  return [site, MAP_DATA];
}
