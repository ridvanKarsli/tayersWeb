import type { FeatureCollection, Point, Position } from "geojson";
import type { SymbolLayerSpecification } from "maplibre-gl";
import { EXIT_COLORS, exitColor } from "@/shared/map/exits";
import { LABEL_FONT } from "@/shared/map/labels";
import type { ExitRoute } from "../domain/settlementDetail";

/** Çıkışların vardığı yerlerin işaretleri: beyaz halkanın içinde orada biten çıkışların numaraları. */

export const EXIT_ENDS = "exit-ends";
/** Birden çok çıkışın işareti hiçbir çıkışın rengini taşımaz. */
const GROUP_COLOR = "#33443d";

const HEIGHT_PX = 26;
const CHAR_PX = 7.5;
const GAP_PX = 2;

interface End {
  readonly at: Position;
  readonly numbers: readonly number[];
}

/**
 * Bu yakınlıkta işaretleri birbirine değen uçlar tek işarette toplanır; harita yakınlaşınca
 * yeniden ayrılırlar.
 */
export function exitEnds(
  exits: readonly ExitRoute[],
  zoom: number,
): FeatureCollection<Point, { readonly name: string; readonly image: string }> {
  let ends: End[] = exits.flatMap(({ number, geometry }) => {
    const line =
      geometry.type === "LineString" ? geometry.coordinates : (geometry.coordinates.at(-1) ?? []);
    const at = line.at(-1);
    return at ? [{ at, numbers: [number] }] : [];
  });
  for (let pair = touching(ends, zoom); pair; pair = touching(ends, zoom)) {
    const [a, b] = pair;
    ends = [...ends.filter((end) => end !== a && end !== b), merge(a, b)];
  }
  return {
    type: "FeatureCollection",
    features: ends.map(({ at, numbers }) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: at },
      properties: {
        name: numberRanges(numbers),
        image: imageId(numbers.length > 1 ? GROUP_COLOR : exitColor(numbers[0] ?? 1)),
      },
    })),
  };
}

function touching(ends: readonly End[], zoom: number): [End, End] | null {
  for (const [index, a] of ends.entries()) {
    for (const b of ends.slice(index + 1)) {
      const [ax, ay] = pixels(a.at, zoom);
      const [bx, by] = pixels(b.at, zoom);
      if (
        Math.abs(ax - bx) < (widthPx(a) + widthPx(b)) / 2 + GAP_PX &&
        Math.abs(ay - by) < HEIGHT_PX + GAP_PX
      ) {
        return [a, b];
      }
    }
  }
  return null;
}

function merge(a: End, b: End): End {
  const share = b.numbers.length / (a.numbers.length + b.numbers.length);
  return {
    at: a.at.map((value, axis) => value + ((b.at[axis] ?? value) - value) * share),
    numbers: [...a.numbers, ...b.numbers].sort((x, y) => x - y),
  };
}

function widthPx({ numbers }: End): number {
  return HEIGHT_PX + (numberRanges(numbers).length - 1) * CHAR_PX;
}

/** Web Mercator'da piksel yeri (dünya 0. yakınlıkta 512 piksel). */
function pixels([lon = 0, lat = 0]: Position, zoom: number): [number, number] {
  const world = 512 * 2 ** zoom;
  const north = Math.asinh(Math.tan((lat * Math.PI) / 180)) / (2 * Math.PI);
  return [(lon / 360) * world, -north * world];
}

/** Ardışık en az üç numara kısalır: "1–4, 7". */
export function numberRanges(numbers: readonly number[]): string {
  const runs: number[][] = [];
  for (const number of numbers) {
    const run = runs.at(-1);
    if (run?.at(-1) === number - 1) {
      run.push(number);
    } else {
      runs.push([number]);
    }
  }
  return runs
    .map((run) => (run.length > 2 ? `${run[0]}–${run.at(-1)}` : run.join(", ")))
    .join(", ");
}

/** İşaret, yazısının eninde uzayan bir resimdir. */
export function exitEndLayer(): SymbolLayerSpecification {
  return {
    id: EXIT_ENDS,
    type: "symbol",
    source: EXIT_ENDS,
    layout: {
      "icon-image": ["get", "image"],
      "icon-text-fit": "both",
      "icon-allow-overlap": true,
      "text-field": ["get", "name"],
      "text-font": [LABEL_FONT],
      "text-size": 13,
      "text-max-width": 20,
      "text-allow-overlap": true,
    },
    paint: { "text-color": "#11231e" },
  };
}

const imageId = (color: string): string => `exit-end-${color}`;

const PIXEL_RATIO = 2;
const BORDER_PX = 3;

interface EndImage {
  readonly id: string;
  readonly image: { width: number; height: number; data: Uint8ClampedArray };
  readonly options: {
    pixelRatio: number;
    stretchX: [number, number][];
    stretchY: [number, number][];
    content: [number, number, number, number];
  };
}

export function exitEndImages(): EndImage[] {
  const size = HEIGHT_PX * PIXEL_RATIO;
  const middle = size / 2;
  return [...EXIT_COLORS, GROUP_COLOR].map((color) => ({
    id: imageId(color),
    image: { width: size, height: size, data: ring(size, BORDER_PX * PIXEL_RATIO, color) },
    options: {
      pixelRatio: PIXEL_RATIO,
      stretchX: [[middle - 1, middle + 1]],
      stretchY: [[middle - 1, middle + 1]],
      // Tek rakamlık yazının kutusu: halka o zaman tam yuvarlaktır.
      content: [middle - 8, middle - 16, middle + 8, middle + 16],
    },
  }));
}

/** İçi beyaz, `color` kenarlı daire (RGBA). */
function ring(size: number, border: number, color: string): Uint8ClampedArray {
  const data = new Uint8ClampedArray(size * size * 4);
  const rgb = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
  const middle = (size - 1) / 2;
  for (let index = 0; index < size * size; index += 1) {
    const radius = Math.hypot((index % size) - middle, Math.floor(index / size) - middle);
    const inside = clamp(size / 2 - radius);
    const edge = clamp(radius - (size / 2 - border) + 0.5);
    rgb.forEach((channel, offset) => {
      data[index * 4 + offset] = 255 + (channel - 255) * edge;
    });
    data[index * 4 + 3] = 255 * inside;
  }
  return data;
}

const clamp = (value: number): number => Math.max(0, Math.min(1, value));
