/** Haritaların tarayıcıdan yüklediği katmanların bu uygulamadaki adresleri. */

const province = (slug: string): string => `/harita-veri/${encodeURIComponent(slug)}`;

export const BOUNDARIES_URL = "/harita-veri/iller";

export function provinceMapUrls(slug: string) {
  return {
    land: `${province(slug)}/sinirlar`,
    roads: `${province(slug)}/yollar`,
    exits: `${province(slug)}/cikislar`,
  };
}

export function detailMapUrls(slug: string, district: string, name: string) {
  return {
    land: `${province(slug)}/sinirlar`,
    surroundings: `${province(slug)}/cevre/${encodeURIComponent(district)}/${encodeURIComponent(name)}`,
  };
}
