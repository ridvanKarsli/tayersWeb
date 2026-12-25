import type { Feature, FeatureCollection, Point } from "geojson";
import type { ExpressionSpecification, LayerSpecification } from "maplibre-gl";
import { RISK_COLORS, RISK_GROUPS } from "@/shared/assessment/assessment";
import { riskGroupOf, type SettlementPoint } from "@/shared/assessment/settlement";
import { seaNameLayer } from "@/shared/map/baseStyle";
import { labelLayer } from "@/shared/map/labels";
import {
  areaNameLayers,
  borderLayers,
  groundLayers,
  selectedDistrictLayers,
  veilLayers,
} from "@/shared/map/land";
import { tileLayerSpec, type LayerKind } from "@/shared/map/layers";
import { roadLayers } from "@/shared/map/roads";
import type { MapTheme } from "@/shared/map/theme";

/** İl haritasının katmanları (saf; harita nesnesine dokunmaz). */

export const ROADS_SOURCE = "roads";
export const SETTLEMENTS_SOURCE = "settlements";
export const SETTLEMENT_LAYER = "settlement-points";

/** Seçili yerleşimin çıkışları gibi sonradan eklenen çizgiler noktaların altında kalır. */
export const POINTS_BOTTOM_LAYER = "settlement-halo";

export interface SettlementProperties {
  readonly id: number;
  readonly name: string;
  readonly riskGroup: string;
  /** Üst üste binen noktalarda riski yüksek olan üstte çizilir. */
  readonly order: number;
  readonly population: number;
  readonly selected: boolean;
}

const ALWAYS_ON_TOP = 1000;

export function settlementFeatures(
  points: readonly SettlementPoint[],
  selectedId: number | null,
): FeatureCollection<Point, SettlementProperties> {
  return {
    type: "FeatureCollection",
    features: points.map((point): Feature<Point, SettlementProperties> => ({
      type: "Feature",
      id: point.id,
      geometry: { type: "Point", coordinates: [point.lon, point.lat] },
      properties: {
        id: point.id,
        name: point.name,
        riskGroup: riskGroupOf(point),
        order: point.id === selectedId ? ALWAYS_ON_TOP : (point.riskScore ?? -1),
        population: point.population ?? 0,
        selected: point.id === selectedId,
      },
    })),
  };
}

const riskColor: ExpressionSpecification = [
  "match",
  ["get", "riskGroup"],
  ...RISK_GROUPS.flatMap((group) => [group, RISK_COLORS[group]]),
  RISK_COLORS.none,
] as unknown as ExpressionSpecification;

/** Nüfusa göre büyür; nüfusu bilinmeyen yer en küçük boydadır. */
const byPopulation = (sizes: readonly [number, number, number]): ExpressionSpecification => [
  "interpolate",
  ["linear"],
  ["get", "population"],
  0,
  sizes[0],
  1000,
  sizes[1],
  10000,
  sizes[2],
];

const pointRadius: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["zoom"],
  6.5,
  byPopulation([1.8, 2.6, 4.2]),
  8.5,
  byPopulation([3, 4.4, 7.2]),
  13,
  byPopulation([6, 9, 14]),
];

const selected: ExpressionSpecification = ["get", "selected"];
const highlighted: ExpressionSpecification = ["boolean", ["feature-state", "hover"], false];
const emphasized: ExpressionSpecification = ["any", selected, highlighted];
const unscored: ExpressionSpecification = ["==", ["get", "riskGroup"], "none"];

function pointLayers(theme: MapTheme): LayerSpecification[] {
  return [
    {
      id: POINTS_BOTTOM_LAYER,
      type: "circle",
      source: SETTLEMENTS_SOURCE,
      paint: {
        "circle-color": theme.selectedStroke,
        "circle-opacity": ["case", emphasized, 0.2, 0],
        "circle-radius": 20,
      },
    },
    {
      id: SETTLEMENT_LAYER,
      type: "circle",
      source: SETTLEMENTS_SOURCE,
      layout: { "circle-sort-key": ["get", "order"] },
      paint: {
        // Puanı olmayan yer içi boş halkadır: renk körlüğünde de puanlılardan ayrılır.
        "circle-color": ["case", unscored, theme.pointHollow, riskColor],
        "circle-radius": pointRadius,
        "circle-stroke-color": [
          "case",
          emphasized,
          theme.selectedStroke,
          unscored,
          RISK_COLORS.none,
          theme.pointStroke,
        ],
        "circle-stroke-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          6.5,
          ["case", emphasized, 2, unscored, 1, 0.6],
          10,
          ["case", emphasized, 3, unscored, 1.8, 1.4],
        ],
      },
    },
  ];
}

export interface LayerOptions {
  readonly theme: MapTheme;
  /** Eklenmiş karo kaynakları, çizim sırasıyla. */
  readonly tiles: readonly LayerKind[];
  readonly opacities: Readonly<Record<LayerKind, number>>;
  /** Katman açılıp kapanırken geçiş süresi; hareket azaltılmışsa 0. */
  readonly fadeMs: number;
}

export function provinceLayers({
  theme,
  tiles,
  opacities,
  fadeMs,
}: LayerOptions): LayerSpecification[] {
  return [
    ...groundLayers(theme),
    ...tiles.map((kind) => tileLayerSpec(kind, opacities[kind], fadeMs, theme.dark)),
    ...veilLayers(theme),
    ...selectedDistrictLayers(theme),
    ...roadLayers(ROADS_SOURCE, theme, fadeMs),
    ...borderLayers(theme),
    ...pointLayers(theme),
    seaNameLayer(theme),
    labelLayer({
      id: "settlement-names",
      source: SETTLEMENTS_SOURCE,
      theme,
      minzoom: 9.6,
      size: ["interpolate", ["linear"], ["zoom"], 10, 11, 14, 14.5],
      layout: {
        "text-variable-anchor": ["top", "bottom", "right", "left"],
        "text-radial-offset": 0.85,
        "text-justify": "auto",
        // Yer kalmazsa riski yüksek yerin adı yazılır.
        "symbol-sort-key": ["-", ["get", "order"]],
      },
    }),
    ...areaNameLayers(theme),
  ];
}
