import type { RiskClass } from "@/shared/assessment/assessment";

export const PLACE_KINDS = ["PROVINCE", "DISTRICT", "SETTLEMENT"] as const;

/** Adıyla aranan yer: il, ilçe ya da yerleşim. */
export interface Place {
  readonly kind: (typeof PLACE_KINDS)[number];
  readonly name: string;
  readonly slug: string;
  readonly provinceName: string;
  readonly provinceSlug: string;
  /** İlde `null`. */
  readonly districtName: string | null;
  readonly districtSlug: string | null;
  readonly population: number | null;
  /** Yalnızca puanı olan yerleşimde. */
  readonly riskClass: RiskClass | null;
}

/** Bundan kısa metin aranmaz: tek harf binlerce yere uyar. */
export const MIN_QUERY_LENGTH = 2;

export function isSearchable(query: string): boolean {
  return query.trim().length >= MIN_QUERY_LENGTH;
}

/** Yerin sayfası: ilin ve ilçenin haritası, yerleşimin kendi sayfası. */
export function placePath(place: Place): string {
  switch (place.kind) {
    case "PROVINCE":
      return `/harita/${place.slug}`;
    case "DISTRICT":
      return `/harita/${place.provinceSlug}?ilce=${place.slug}`;
    case "SETTLEMENT":
      return `/yerlesim/${place.provinceSlug}/${place.districtSlug}/${place.slug}`;
  }
}

/** Aynı adı taşıyan yerleri ayıran satır: "Datça, Muğla", "Muğla ilçesi". */
export function placeContext(place: Place): string {
  switch (place.kind) {
    case "PROVINCE":
      return "İl";
    case "DISTRICT":
      return `${place.provinceName} ilçesi`;
    case "SETTLEMENT":
      return `${place.districtName}, ${place.provinceName}`;
  }
}
