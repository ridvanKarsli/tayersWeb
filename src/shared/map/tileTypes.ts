/**
 * Haritanın resim karo kümeleri: yangına yatkın orman ve maki, gölgeli arazi kabartması, deniz ve
 * göller. Analiz motoru Türkiye geneli için üretir; tarayıcı karoları bu uygulamanın kendi
 * adresinden alır (`/karolar/{küme}/{z}/{x}/{y}`). Saf türler; domain katmanları da kullanır.
 */

export type LayerKind = "vegetation" | "relief" | "water";

/** Bir karo kümesi: adresteki adı, veri sürümü (önbellek için), yakınlık aralığı ve alanı. */
export interface TileSet {
  readonly name: string;
  readonly version: string;
  readonly minZoom: number;
  readonly maxZoom: number;
  readonly bounds: readonly [number, number, number, number];
}

export type MapTiles = Readonly<Record<LayerKind, TileSet | null>>;

export const NO_TILES: MapTiles = { vegetation: null, relief: null, water: null };

export const TILE_SET_NAMES: Readonly<Record<LayerKind, string>> = {
  vegetation: "orman",
  relief: "arazi",
  water: "su",
};
