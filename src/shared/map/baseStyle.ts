import type { FeatureCollection, Point } from "geojson";
import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import { labelLayer } from "./labels";
import type { MapTheme } from "./theme";

/**
 * Haritaların ortak altlığı: deniz ve komşu ülkelerin karası. Türkiye'nin illerini her harita
 * kendi verisinden çizer.
 *
 * Çalışma anında dış servise bağlanılmaz. `glyphs` adresi verilmez; harita yazılarını sayfanın
 * kendi yazı tipiyle tarayıcı çizer (bkz. `labels.ts`).
 */
export const FOREIGN_LAND_SOURCE = "foreign-land";
const FOREIGN_LAND_URL = "/harita/komsu-kara.json";
const SEA_NAMES_SOURCE = "sea-names";

export function baseStyle(theme: MapTheme): StyleSpecification {
  return {
    version: 8,
    sources: {
      [FOREIGN_LAND_SOURCE]: { type: "geojson", data: FOREIGN_LAND_URL },
      [SEA_NAMES_SOURCE]: { type: "geojson", data: SEA_NAMES },
    },
    layers: [
      { id: "sea", type: "background", paint: { "background-color": theme.sea } },
      {
        id: "foreign-land",
        type: "fill",
        source: FOREIGN_LAND_SOURCE,
        paint: { "fill-color": theme.foreign },
      },
    ],
  };
}

/**
 * Deniz adları kıyı boyunca birkaç yerde durur: hangi il açılırsa açılsın görünen denizin adı
 * yazılır. Aynı ekrana düşen eş adlardan `text-padding` payı içinde kalanlar gizlenir.
 */
const SEAS: Readonly<Record<string, readonly (readonly [lon: number, lat: number])[]>> = {
  Karadeniz: [
    [37.8, 41.6],
    [30.6, 41.62],
    [33.2, 42.3],
    [35.9, 42.05],
    [39.4, 41.45],
    [40.7, 41.4],
    [28.75, 41.55],
  ],
  "Marmara Denizi": [[28.1, 40.72]],
  "Ege Denizi": [
    [25.7, 38.85],
    [26.3, 38.0],
    [26.95, 37.45],
  ],
  Akdeniz: [
    [31.2, 36.3],
    [34.3, 36.15],
    [28.75, 36.3],
    [27.65, 36.52],
    [32.4, 35.85],
    [35.55, 36.4],
  ],
};

const SEA_NAMES: FeatureCollection<Point, { readonly name: string; readonly main: boolean }> = {
  type: "FeatureCollection",
  features: Object.entries(SEAS).flatMap(([name, points]) =>
    points.map(([lon, lat], index) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [lon, lat] },
      properties: { name, main: index === 0 },
    })),
  ),
};

/** `mainOnly`: bütün ülke görünürken her denizin adı bir kez yazılır. */
export function seaNameLayer(theme: MapTheme, mainOnly = false): LayerSpecification {
  return labelLayer({
    id: "sea-names",
    source: SEA_NAMES_SOURCE,
    theme,
    ...(mainOnly ? { filter: ["get", "main"] } : {}),
    minzoom: 4.7,
    size: ["interpolate", ["linear"], ["zoom"], 5, 11, 9, 16],
    layout: {
      "text-letter-spacing": 0.12,
      "text-padding": 24,
      "text-max-width": 6,
      "text-allow-overlap": mainOnly,
    },
    paint: { "text-color": theme.seaLabel, "text-halo-width": 0 },
  });
}
