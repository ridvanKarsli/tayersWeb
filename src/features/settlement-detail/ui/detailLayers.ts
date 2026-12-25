import type { Feature, FeatureCollection, Geometry, Point } from "geojson";
import type { ExpressionSpecification, LayerSpecification, Map as MapLibreMap } from "maplibre-gl";
import { seaNameLayer } from "@/shared/map/baseStyle";
import { exitColor, exitLineLayers, exitOffset } from "@/shared/map/exits";
import { LABEL_FONT, labelLayer } from "@/shared/map/labels";
import { borderLayers, groundLayers } from "@/shared/map/land";
import { tileLayerSpec, type LayerKind } from "@/shared/map/layers";
import { roadLayers } from "@/shared/map/roads";
import type { MapTheme } from "@/shared/map/theme";
import type { ExitRoute, SettlementDetail, Surroundings } from "../domain/settlementDetail";
import { EXIT_ENDS, exitEndLayer } from "./exitEnds";

/** Yerleşim haritasının kaynak ve katmanları. */

export const SURROUNDINGS_SOURCE = "surroundings";
export const FIRE_LAYER = "fires";
export const FIRE_COLOR = "#f0480c";
export const CRITICAL_COLOR = "#c0151b";
const FOOTPRINT_COLOR = "#2f5d50";
const DRAW_MS = 1400;

/** Çevre katmanları bir kaynakta: yollar çizgi, yerleşimler nokta. */
export function surroundingFeatures({ settlements, roads }: Surroundings): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: [
      ...roads.features,
      ...settlements.map(({ settlement }): Feature<Point> => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [settlement.lon, settlement.lat] },
        properties: { name: settlement.name },
      })),
    ],
  };
}

/** Çıkış çizgileri; il haritası seçili yerleşiminkileri bu biçimde yükler. */
export function exitFeatures(exits: readonly ExitRoute[]): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: exits.map(({ number, geometry }) => ({
      type: "Feature",
      geometry,
      properties: { number },
    })),
  };
}

export function settlementPoint({ settlement }: SettlementDetail): Point {
  return { type: "Point", coordinates: [settlement.lon, settlement.lat] };
}

function collection(geometry: Geometry | null, name = ""): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: geometry ? [{ type: "Feature", geometry, properties: { name } }] : [],
  };
}

/** Stabilize kesimler: çıkış çizgisinin ortasında beyaz kesikler. */
function trackFeatures(exits: readonly ExitRoute[]): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: exits.flatMap(({ number, trackGeometry }) =>
      trackGeometry
        ? [{ type: "Feature" as const, geometry: trackGeometry, properties: { number } }]
        : [],
    ),
  };
}

const trackLayerId = (number: number): string => `track-${number}`;
const exitLayerId = (number: number): string => `exit-${number}`;

export function addDetailSources(map: MapLibreMap, detail: SettlementDetail): void {
  const { settlement, access, nearbyFires } = detail;
  const exits = access?.exits ?? [];
  const add = (id: string, data: FeatureCollection): void => {
    map.addSource(id, { type: "geojson", data });
  };
  add("footprint", collection(settlement.footprint));
  add("critical-edges", collection(access?.criticalEdges ?? null));
  add("critical-nodes", collection(access?.criticalNodes ?? null));
  add("fires", nearbyFires ?? collection(null));
  add(EXIT_ENDS, collection(null));
  add("tracks", trackFeatures(exits));
  add("settlement", collection(settlementPoint(detail), settlement.name));
  // Her çıkış ayrı kaynaktır: çizim animasyonu yolun uzunluk oranını (line-progress) kullanır.
  for (const { number, geometry } of exits) {
    map.addSource(exitLayerId(number), {
      type: "geojson",
      lineMetrics: true,
      data: collection(geometry),
    });
  }
}

/** Yolun baştan `progress` oranına kadar olan kısmı görünür (0–1). */
function drawnUpTo(number: number, progress: number): ExpressionSpecification {
  const color = exitColor(number);
  return progress >= 1
    ? ["step", ["line-progress"], color, 1, color]
    : ["step", ["line-progress"], color, Math.max(progress, 0.0001), "rgba(0, 0, 0, 0)"];
}

export interface DetailLayerOptions {
  readonly theme: MapTheme;
  readonly tiles: readonly LayerKind[];
  readonly opacities: Readonly<Record<LayerKind, number>>;
  readonly exits: readonly ExitRoute[];
  /** Çıkış yollarının açılışta görünen oranı. */
  readonly drawn: 0 | 1;
  /** Dar haritada yerleşimin adı kenarda kesilmesin diye üste ya da alta yazılır. */
  readonly narrow: boolean;
}

/** Haritanın katmanları, alttan üste. */
export function detailLayers({
  theme,
  tiles,
  opacities,
  exits,
  drawn,
  narrow,
}: DetailLayerOptions): LayerSpecification[] {
  return [
    ...groundLayers(theme),
    ...tiles.map((kind) => tileLayerSpec(kind, opacities[kind], 0, theme.dark)),
    ...borderLayers(theme),
    ...roadLayers(SURROUNDINGS_SOURCE, theme),
    {
      id: "footprint",
      type: "fill",
      source: "footprint",
      paint: { "fill-color": FOOTPRINT_COLOR, "fill-opacity": 0.2 },
    },
    {
      id: "footprint-line",
      type: "line",
      source: "footprint",
      paint: { "line-color": theme.dark ? "#8fcbb3" : FOOTPRINT_COLOR, "line-width": 1.4 },
    },
    {
      id: FIRE_LAYER,
      type: "symbol",
      source: "fires",
      layout: {
        // Biçimiyle de ayrılır: haritadaki öteki işaretler yuvarlaktır.
        "text-field": "▲",
        "text-font": [LABEL_FONT],
        "text-size": ["interpolate", ["linear"], ["zoom"], 9, 13, 15, 22],
        "text-allow-overlap": true,
        "text-ignore-placement": true,
      },
      paint: { "text-color": FIRE_COLOR, "text-halo-color": "#ffffff", "text-halo-width": 1.5 },
    },
    {
      id: "critical-edges",
      type: "line",
      source: "critical-edges",
      layout: { "line-cap": "round" },
      paint: { "line-color": CRITICAL_COLOR, "line-width": 13 },
    },
    ...exits.flatMap(({ number }) =>
      exitLineLayers({
        id: exitLayerId(number),
        source: exitLayerId(number),
        number,
        count: exits.length,
        paint: { "line-gradient": drawnUpTo(number, drawn) },
      }),
    ),
    ...exits.map(({ number }): LayerSpecification => ({
      id: trackLayerId(number),
      type: "line",
      source: "tracks",
      filter: ["==", ["get", "number"], number],
      paint: {
        "line-color": "#ffffff",
        "line-width": 2,
        "line-dasharray": [2, 2.5],
        "line-offset": exitOffset(number, exits.length),
        "line-opacity": drawn,
        "line-opacity-transition": { duration: 300, delay: 0 },
      },
    })),
    {
      id: "critical-nodes",
      type: "circle",
      source: "critical-nodes",
      paint: {
        "circle-color": "#ffffff",
        "circle-radius": 5.5,
        "circle-stroke-color": CRITICAL_COLOR,
        "circle-stroke-width": 3,
      },
    },
    {
      id: "surrounding-settlements",
      type: "circle",
      source: SURROUNDINGS_SOURCE,
      filter: ["has", "name"],
      paint: {
        "circle-color": theme.labelSoft,
        "circle-radius": 4,
        "circle-stroke-color": theme.pointStroke,
        "circle-stroke-width": 1.4,
      },
    },
    {
      id: "settlement",
      type: "circle",
      source: "settlement",
      paint: {
        "circle-color": theme.selectedStroke,
        "circle-radius": 6,
        "circle-stroke-color": theme.pointStroke,
        "circle-stroke-width": 2.5,
      },
    },
    seaNameLayer(theme),
    labelLayer({
      id: "surrounding-names",
      source: SURROUNDINGS_SOURCE,
      theme,
      filter: ["has", "name"],
      size: ["interpolate", ["linear"], ["zoom"], 9, 11, 14, 14],
      layout: SIDE_LABEL,
    }),
    exitEndLayer(),
    labelLayer({
      id: "settlement-name",
      source: "settlement",
      theme,
      size: 16,
      layout: {
        ...SIDE_LABEL,
        "text-variable-anchor": awayFrom(exits, narrow),
        "text-allow-overlap": true,
      },
      paint: { "text-halo-width": 2 },
    }),
  ];
}

/** Yerleşimin adı çıkışların ters yanına yazılır; yolu ve kritik kavşakları örtmez. */
function awayFrom(
  exits: readonly ExitRoute[],
  narrow: boolean,
): ("left" | "right" | "top" | "bottom")[] {
  const towards = narrow ? Math.cos : Math.sin;
  const sum = exits.reduce(
    (total, { bearingDeg }) => total + towards(((bearingDeg ?? 0) * Math.PI) / 180),
    0,
  );
  const sides = narrow ? (["top", "bottom"] as const) : (["right", "left"] as const);
  return sum > 0 ? [...sides] : [...sides].reverse();
}

const SIDE_LABEL = {
  "text-variable-anchor": ["left", "right", "top", "bottom"],
  "text-radial-offset": 0.9,
  "text-justify": "auto",
} satisfies Parameters<typeof labelLayer>[0]["layout"];

/** Tabloda seçilen çıkış öne çıkar, ötekiler soluklaşır. */
export function emphasizeExit(
  map: MapLibreMap,
  exits: readonly ExitRoute[],
  active: number | null,
): void {
  for (const { number } of exits) {
    const opacity = active === null || active === number ? 1 : 0.18;
    map.setPaintProperty(exitLayerId(number), "line-opacity", opacity);
    map.setPaintProperty(`${exitLayerId(number)}-casing`, "line-opacity", opacity * 0.85);
    map.setPaintProperty(trackLayerId(number), "line-opacity", opacity);
  }
}

const easeOut = (t: number): number => 1 - (1 - t) ** 3;

function showTracks(map: MapLibreMap, exits: readonly ExitRoute[]): void {
  for (const { number } of exits) {
    map.setPaintProperty(trackLayerId(number), "line-opacity", 1);
  }
}

/** Çıkış yollarını yerleşimden dışarı doğru bir kez çizer; dönen fonksiyon çizimi durdurur. */
export function animateExits(map: MapLibreMap, exits: readonly ExitRoute[]): () => void {
  const start = performance.now();
  let frame = 0;
  const step = (now: number): void => {
    const progress = easeOut(Math.min(1, (now - start) / DRAW_MS));
    for (const { number } of exits) {
      map.setPaintProperty(exitLayerId(number), "line-gradient", drawnUpTo(number, progress));
    }
    if (progress < 1) {
      frame = requestAnimationFrame(step);
    } else {
      showTracks(map, exits);
    }
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}
