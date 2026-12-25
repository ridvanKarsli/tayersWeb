import type {
  ExpressionSpecification,
  LayerSpecification,
  Map as MapLibreMap,
  SourceSpecification,
} from "maplibre-gl";
import type { LayerKind, MapTiles, TileSet } from "./tileTypes";

/** Resim karolarının kaynakları ve katmanları; il ve yerleşim haritaları aynı kümeleri serer. */

export type { LayerKind, MapTiles, TileSet } from "./tileTypes";
export { NO_TILES } from "./tileTypes";

/**
 * Çizim sırası: önce kabartma, üstüne yarı saydam orman (gölgeler orman altından seçilir), en üste
 * su (sınırların kabaca çizdiği kıyıyı düzeltir).
 */
const LAYER_ORDER: readonly LayerKind[] = ["relief", "vegetation", "water"];

export function presentLayers(tiles: MapTiles): LayerKind[] {
  return LAYER_ORDER.filter((kind) => tiles[kind] !== null);
}

export function tileSource(set: TileSet): SourceSpecification {
  return {
    type: "raster",
    tiles: [`/karolar/${set.name}/{z}/{x}/{y}?v=${encodeURIComponent(set.version)}`],
    tileSize: 256,
    minzoom: set.minZoom,
    // Üstünde harita karoyu büyütür (kabartma yumuşak bir yüzey, bozulmaz).
    maxzoom: set.maxZoom,
    bounds: [...set.bounds],
  };
}

export function addTileSources(map: MapLibreMap, tiles: MapTiles): void {
  for (const kind of presentLayers(tiles)) {
    const set = tiles[kind];
    if (set) {
      map.addSource(kind, tileSource(set));
    }
  }
}

/** Yakınlaştıkça katmanın saydamlığı: orman geri çekilir ki yollar ve noktalar öne çıksın. */
const CLOSE_UP: Readonly<Record<LayerKind, number>> = { vegetation: 0.75, relief: 0.85, water: 1 };

export function layerOpacity(kind: LayerKind, base: number): ExpressionSpecification {
  return ["interpolate", ["linear"], ["zoom"], 11, base, 15, base * CLOSE_UP[kind]];
}

/** Koyu temada su karosu denizin koyu tonuna çekilir. */
const DARK_WATER = { "raster-brightness-max": 0.13, "raster-saturation": 0.6 };

export function tileLayerSpec(
  kind: LayerKind,
  base: number,
  fadeMs: number,
  dark = false,
): LayerSpecification {
  return {
    id: kind,
    type: "raster",
    source: kind,
    paint: {
      ...(kind === "water" && dark ? DARK_WATER : {}),
      "raster-opacity": layerOpacity(kind, base),
      "raster-opacity-transition": { duration: fadeMs, delay: 0 },
      "raster-resampling": "linear",
      "raster-fade-duration": fadeMs,
    },
  };
}

export function layerOpacities(element: HTMLElement): Readonly<Record<LayerKind, number>> {
  const style = getComputedStyle(element);
  const read = (name: string, fallback: number): number =>
    Number.parseFloat(style.getPropertyValue(name)) || fallback;
  return {
    vegetation: read("--map-vegetation-opacity", 0.7),
    relief: read("--map-relief-opacity", 0.6),
    water: 1,
  };
}
