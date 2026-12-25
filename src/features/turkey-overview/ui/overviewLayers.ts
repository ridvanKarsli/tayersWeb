import type { FeatureCollection, MultiPolygon, Point, Polygon } from "geojson";
import type { ExpressionSpecification, LayerSpecification } from "maplibre-gl";
import { seaNameLayer } from "@/shared/map/baseStyle";
import { labelLayer } from "@/shared/map/labels";
import type { MapTheme } from "@/shared/map/theme";
import {
  metricValue,
  shareStep,
  type OverviewMetric,
  type ProvinceBoundary,
  type ProvinceOverview,
} from "../domain/overview";

/** Türkiye özet haritasının kaynak ve katmanları (saf; harita nesnesine dokunmaz). */

export const PROVINCES_SOURCE = "provinces";
export const NAMES_SOURCE = "province-names";
export const PROVINCE_FILL_LAYER = "province-fill";

/** Sarıdan koyu kırmızıya sıralı basamaklar: risk sınıflarının renk ailesi. */
export const STEP_COLORS = ["#f8eec9", "#f2d16b", "#ec9a3c", "#c8451f", "#8f1d21"] as const;
const NO_VALUE_COLOR = "#c9cfca";

/** Bu basamaktan sonra zemin koyudur; il adı beyaz yazılır. */
const DARK_STEP = 3;

export function boundaryFeatures(
  provinces: readonly ProvinceBoundary[],
): FeatureCollection<Polygon | MultiPolygon, { readonly slug: string }> {
  return {
    type: "FeatureCollection",
    features: provinces.map(({ slug, boundary }) => ({
      type: "Feature",
      geometry: boundary,
      properties: { slug },
    })),
  };
}

export function stepOf(province: ProvinceOverview, metric: OverviewMetric): number {
  return shareStep(metricValue(province, metric)) ?? -1;
}

export function nameFeatures(
  provinces: readonly ProvinceOverview[],
  metric: OverviewMetric,
): FeatureCollection<Point, { readonly name: string; readonly step: number }> {
  return {
    type: "FeatureCollection",
    features: provinces.map((province) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [province.labelPoint.lon, province.labelPoint.lat],
      },
      properties: { name: province.name, step: stepOf(province, metric) },
    })),
  };
}

/** İlin basamağı ve üzerine gelinip gelinmediği haritaya `feature-state` ile yazılır. */
const stepColor: ExpressionSpecification = [
  "match",
  ["coalesce", ["feature-state", "step"], -1],
  ...STEP_COLORS.flatMap((color, step) => [step, color]),
  NO_VALUE_COLOR,
] as unknown as ExpressionSpecification;

const hovered: ExpressionSpecification = ["boolean", ["feature-state", "hover"], false];
const onDark: ExpressionSpecification = [">=", ["get", "step"], DARK_STEP];

export function overviewLayers(theme: MapTheme): LayerSpecification[] {
  return [
    {
      id: PROVINCE_FILL_LAYER,
      type: "fill",
      source: PROVINCES_SOURCE,
      paint: { "fill-color": stepColor },
    },
    {
      id: "province-line",
      type: "line",
      source: PROVINCES_SOURCE,
      layout: { "line-join": "round" },
      paint: { "line-color": theme.provinceLine, "line-width": 0.9 },
    },
    {
      id: "province-hover",
      type: "line",
      source: PROVINCES_SOURCE,
      layout: { "line-join": "round" },
      paint: {
        "line-color": theme.selectedStroke,
        "line-width": 2.4,
        "line-opacity": ["case", hovered, 1, 0],
      },
    },
    seaNameLayer(theme, true),
    labelLayer({
      id: "province-names",
      source: NAMES_SOURCE,
      theme,
      size: ["interpolate", ["linear"], ["zoom"], 4, 9, 4.4, 9.5, 5.4, 11, 6, 13.5, 7, 16],
      minzoom: 4,
      layout: {
        "text-max-width": 6,
        "text-padding": 0,
        "text-variable-anchor": ["center", "top", "bottom", "left", "right"],
        "text-radial-offset": 0.2,
        // Yer kalmazsa payı yüksek ilin adı yazılır.
        "symbol-sort-key": ["-", ["get", "step"]],
      },
      paint: {
        "text-color": ["case", onDark, "#ffffff", "#24382f"],
        "text-halo-color": ["case", onDark, "rgba(90, 20, 15, 0.6)", "rgba(255, 255, 255, 0.8)"],
        "text-halo-width": 1.1,
      },
    }),
  ];
}
