import type { LayerSpecification } from "maplibre-gl";
import type { MapTheme } from "./theme";

/** Yol sınıfı, 9. ve 14. yakınlıktaki kalınlığı (piksel) ve saydamlığı; önemsizden önemliye. */
const ROAD_STYLES = [
  ["unclassified", 0.4, 1.6, 0.6],
  ["tertiary", 0.6, 2.4, 0.7],
  ["secondary", 0.9, 3.2, 0.8],
  ["primary", 1.3, 4, 0.9],
  ["trunk", 1.8, 5, 1],
  ["motorway", 2.2, 5.6, 1],
] as const;

/** Beyaz kenarlık yalnızca büyük yollarda: orman ve kabartmanın üstünde seçilir kalırlar. */
const CASED: ReadonlySet<string> = new Set(["primary", "trunk", "motorway"]);
const CASING_PX = 1.6;

/** Yol katmanları ve görünürken saydamlıkları (gizlemek için 0 yapılır). */
export const ROAD_LAYERS: readonly (readonly [id: string, opacity: number])[] = [
  ...ROAD_STYLES.filter(([roadClass]) => CASED.has(roadClass)).map(
    ([roadClass, , , opacity]) => [`road-casing-${roadClass}`, opacity * 0.7] as const,
  ),
  ...ROAD_STYLES.map(([roadClass, , , opacity]) => [`road-${roadClass}`, opacity] as const),
];

export function roadLayers(source: string, theme: MapTheme, fadeMs = 0): LayerSpecification[] {
  const line = (
    id: string,
    roadClass: string,
    color: string,
    [far, near]: readonly [number, number],
    opacity: number,
  ): LayerSpecification => ({
    id,
    type: "line",
    source,
    filter: ["==", ["get", "roadClass"], roadClass],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": color,
      "line-opacity": opacity,
      "line-opacity-transition": { duration: fadeMs, delay: 0 },
      "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 9, far, 14, near],
    },
  });
  return [
    ...ROAD_STYLES.filter(([roadClass]) => CASED.has(roadClass)).map(
      ([roadClass, far, near, opacity]) =>
        line(
          `road-casing-${roadClass}`,
          roadClass,
          theme.roadCasing,
          [far + CASING_PX, near + CASING_PX * 1.6],
          opacity * 0.7,
        ),
    ),
    ...ROAD_STYLES.map(([roadClass, far, near, opacity]) =>
      line(`road-${roadClass}`, roadClass, theme.road, [far, near], opacity),
    ),
  ];
}
