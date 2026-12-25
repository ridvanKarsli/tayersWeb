/** Sayı, oran ve tarihlerin Türkçe yazımı. Değer yoksa hep aynı işaret (—) gösterilir. */

const integer = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const longDate = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "long",
  timeZone: "Europe/Istanbul",
});

export const NO_VALUE = "—";

export function formatCount(value: number | null, unit = ""): string {
  return value === null ? NO_VALUE : `${integer.format(value)}${unit}`;
}

export function formatPercent(ratio: number | null): string {
  if (ratio === null) {
    return NO_VALUE;
  }
  // Var olan çok küçük pay "%0" yazılıp yok sayılmasın.
  return ratio > 0 && ratio < 0.005 ? "%1'den az" : `%${integer.format(ratio * 100)}`;
}

/** 1 km'den kısa uzaklık metreyle yazılır: "350 m", "12,4 km". */
export function formatDistance(meters: number): string {
  return meters < 1000 ? `${integer.format(meters)} m` : `${oneDecimal.format(meters / 1000)} km`;
}

/** "5 Kasım 2026"; gün bilgisi metinse (`YYYY-MM-DD`) saat dilimi günü kaydırmaz. */
export function formatDate(value: Date | string): string {
  return longDate.format(typeof value === "string" ? new Date(`${value}T12:00:00Z`) : value);
}
