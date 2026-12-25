import type { FilterSpecification, LayerSpecification, LineLayerSpecification } from "maplibre-gl";

/** Çıkış renkleri: her çıkış haritalarda ve tabloda aynı renkte. */
export const EXIT_COLORS = [
  "#1f6fb2",
  "#b4531a",
  "#8a4fc0",
  "#0f7f68",
  "#b8357a",
  "#4f7a1a",
  "#8a660a",
  "#2b7a92",
  "#5f5f5f",
  "#8c4526",
] as const;

export function exitColor(number: number): string {
  return EXIT_COLORS[(number - 1) % EXIT_COLORS.length] ?? EXIT_COLORS[0];
}

const LINE_PX = 4;
/** Koyu temada da beyaz: çıkış renkleri iki zeminde de seçilir. */
const CASING = "#ffffff";
const MAX_SPREAD_PX = 24;

/**
 * Aynı yolu kullanan çıkışlar üst üste binmesin: her çizgi numarasına göre biraz yana kayar, ortak
 * kesimde yan yana görünürler. Çok çıkışta aralık daralır ki çizgiler yoldan uzaklaşmasın.
 */
export function exitOffset(number: number, count: number): number {
  const gap = Math.min(LINE_PX, MAX_SPREAD_PX / Math.max(1, count - 1));
  return (number - 1 - (count - 1) / 2) * gap;
}

export interface ExitLineOptions {
  readonly id: string;
  readonly source: string;
  readonly number: number;
  /** Yerleşimin toplam çıkışı; çizgilerin yana kayması buna göre dağılır. */
  readonly count: number;
  readonly filter?: FilterSpecification;
  readonly paint?: LineLayerSpecification["paint"];
}

/** Bir çıkışın çizgisi ve onu zeminden ayıran kenarlığı. */
export function exitLineLayers({
  id,
  source,
  number,
  count,
  filter,
  paint,
}: ExitLineOptions): LayerSpecification[] {
  const shared = {
    type: "line" as const,
    source,
    ...(filter ? { filter } : {}),
    layout: { "line-cap": "round" as const, "line-join": "round" as const },
  };
  const offset = exitOffset(number, count);
  return [
    {
      ...shared,
      id: `${id}-casing`,
      paint: {
        "line-color": CASING,
        "line-width": ["interpolate", ["linear"], ["zoom"], 8, LINE_PX, 13, LINE_PX + 3],
        "line-offset": offset,
        "line-opacity": 0.85,
      },
    },
    {
      ...shared,
      id,
      paint: {
        "line-color": exitColor(number),
        "line-width": ["interpolate", ["linear"], ["zoom"], 8, LINE_PX * 0.6, 13, LINE_PX],
        "line-offset": offset,
        ...paint,
      },
    },
  ];
}
