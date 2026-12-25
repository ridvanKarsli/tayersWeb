import type { Feature, FeatureCollection, MultiPolygon, Point, Polygon } from "geojson";
import type { ExpressionSpecification, FilterSpecification, LayerSpecification } from "maplibre-gl";
import { FOREIGN_LAND_SOURCE } from "./baseStyle";
import { labelLayer } from "./labels";
import type { MapTheme } from "./theme";

/** Haritanın kara altlığı: il, ilçeleri ve komşu iller; il ve yerleşim haritaları paylaşır. */

export interface NamedArea {
  readonly name: string;
  readonly slug: string;
  /** Adının yazılacağı yer. */
  readonly labelPoint: { readonly lon: number; readonly lat: number };
  readonly boundary: Polygon | MultiPolygon;
}

export interface LandAreas {
  readonly province: Omit<NamedArea, "labelPoint">;
  readonly districts: readonly NamedArea[];
  readonly neighbors: readonly NamedArea[];
}

type AreaRole = "province" | "district" | "neighbor";
type Role = AreaRole | `${AreaRole}-name`;

export interface LandProperties {
  readonly role: Role;
  readonly name: string;
  readonly slug: string;
}

export const LAND_SOURCE = "land";
export const NEIGHBOR_LAYER = "neighbor-fill";

export function landFeatures({
  province,
  districts,
  neighbors,
}: LandAreas): FeatureCollection<Polygon | MultiPolygon | Point, LandProperties> {
  const area = (role: AreaRole, { name, slug, boundary }: LandAreas["province"]) => ({
    type: "Feature" as const,
    geometry: boundary,
    properties: { role, name, slug },
  });
  const label = (
    role: AreaRole,
    { name, slug, labelPoint }: NamedArea,
  ): Feature<Point, LandProperties> => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [labelPoint.lon, labelPoint.lat] },
    properties: { role: `${role}-name`, name, slug },
  });
  return {
    type: "FeatureCollection",
    features: [
      ...neighbors.flatMap((neighbor) => [area("neighbor", neighbor), label("neighbor", neighbor)]),
      area("province", province),
      ...districts.flatMap((district) => [area("district", district), label("district", district)]),
    ],
  };
}

const withRole = (role: Role): FilterSpecification => ["==", ["get", "role"], role];

/** Resim karolarının altında kalan düz zemin. */
export function groundLayers(theme: MapTheme): LayerSpecification[] {
  return [
    {
      id: NEIGHBOR_LAYER,
      type: "fill",
      source: LAND_SOURCE,
      filter: withRole("neighbor"),
      paint: { "fill-color": theme.neighbor },
    },
    {
      id: "province-fill",
      type: "fill",
      source: LAND_SOURCE,
      filter: withRole("province"),
      paint: { "fill-color": theme.land },
    },
  ];
}

const VEIL_OPACITY = 0.72;

/** Karolar bütün bölgeyi kaplar; il dışı soluklaşır ki göz ilde kalsın. */
export function veilLayers(theme: MapTheme): LayerSpecification[] {
  return [
    {
      id: "foreign-veil",
      type: "fill",
      source: FOREIGN_LAND_SOURCE,
      // Sınır şeridi Türkiye'nin içindedir; yalnız en alttaki zemini doldurur.
      filter: ["==", ["get", "kind"], "land"],
      paint: { "fill-color": theme.foreign, "fill-opacity": VEIL_OPACITY },
    },
    {
      id: "neighbor-veil",
      type: "fill",
      source: LAND_SOURCE,
      filter: withRole("neighbor"),
      paint: { "fill-color": theme.neighbor, "fill-opacity": VEIL_OPACITY },
    },
  ];
}

/** Sınır verisi kabadır; yakında kıyıyı kestiği görülür, bu yüzden orada silinir. */
const FADE_NEARBY: ExpressionSpecification = ["interpolate", ["linear"], ["zoom"], 9.2, 1, 10.2, 0];

export function borderLayers(theme: MapTheme): LayerSpecification[] {
  return [
    {
      id: "neighbor-line",
      type: "line",
      source: LAND_SOURCE,
      filter: withRole("neighbor"),
      paint: { "line-color": theme.neighborLine, "line-width": 1 },
    },
    {
      id: "district-line",
      type: "line",
      source: LAND_SOURCE,
      filter: withRole("district"),
      layout: { "line-join": "round" },
      paint: {
        "line-color": theme.line,
        "line-width": ["interpolate", ["linear"], ["zoom"], 7, 0.7, 11, 1.4],
        "line-dasharray": [3, 2],
        "line-opacity": FADE_NEARBY,
      },
    },
    {
      id: "province-line",
      type: "line",
      source: LAND_SOURCE,
      filter: withRole("province"),
      layout: { "line-join": "round" },
      paint: {
        "line-color": theme.border,
        "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1.4, 11, 2.2],
        "line-opacity": FADE_NEARBY,
      },
    },
  ];
}

const DISTRICT_NAME_SIZE: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["zoom"],
  7,
  11.5,
  9,
  14.5,
  12,
  19,
];

export function areaNameLayers(theme: MapTheme): LayerSpecification[] {
  return [
    labelLayer({
      id: "neighbor-names",
      source: LAND_SOURCE,
      filter: withRole("neighbor-name"),
      theme,
      soft: true,
      size: ["interpolate", ["linear"], ["zoom"], 6.5, 12, 9, 16],
    }),
    labelLayer({
      id: "district-names",
      source: LAND_SOURCE,
      filter: withRole("district-name"),
      theme,
      size: DISTRICT_NAME_SIZE,
      layout: { "text-letter-spacing": 0.03 },
      paint: {
        "text-halo-width": 1.8,
        // Yakında köy adları öne çıkar.
        "text-opacity": ["interpolate", ["linear"], ["zoom"], 11, 1, 13, 0.55],
      },
    }),
  ];
}

const SELECTED_DISTRICT_LAYERS = ["district-selected-fill", "district-selected-line"] as const;

function onlyDistrict(slug: string | null): FilterSpecification {
  return ["all", withRole("district"), ["==", ["get", "slug"], slug ?? ""]] as FilterSpecification;
}

export function selectedDistrictLayers(theme: MapTheme): LayerSpecification[] {
  const [fill, line] = SELECTED_DISTRICT_LAYERS;
  return [
    {
      id: fill,
      type: "fill",
      source: LAND_SOURCE,
      filter: onlyDistrict(null),
      paint: { "fill-color": theme.lineSelected, "fill-opacity": 0.1 },
    },
    {
      id: line,
      type: "line",
      source: LAND_SOURCE,
      filter: onlyDistrict(null),
      layout: { "line-join": "round" },
      paint: { "line-color": theme.lineSelected, "line-width": 2.4, "line-opacity": FADE_NEARBY },
    },
  ];
}

export function selectDistrict(
  map: { setFilter: (layer: string, filter: FilterSpecification) => unknown },
  slug: string | null,
): void {
  for (const layer of SELECTED_DISTRICT_LAYERS) {
    map.setFilter(layer, onlyDistrict(slug));
  }
}
