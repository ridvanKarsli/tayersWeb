import type {
  ExpressionSpecification,
  FilterSpecification,
  SymbolLayerSpecification,
} from "maplibre-gl";
import type { MapTheme } from "./theme";

/**
 * Harita yazıları. Kütüphane kalınlığı ailenin adından okuduğu için sitenin değişken yazı tipi
 * globals.css'te bu adla ikinci kez tanımlanır.
 */
export const LABEL_FONT = "Archivo Semibold";

export interface LabelOptions {
  readonly id: string;
  readonly source: string;
  readonly theme: MapTheme;
  readonly size: number | ExpressionSpecification;
  /** Arka plandaki adlar (komşu iller) daha soluk yazılır. */
  readonly soft?: boolean;
  readonly minzoom?: number;
  readonly filter?: FilterSpecification;
  readonly layout?: SymbolLayerSpecification["layout"];
  readonly paint?: SymbolLayerSpecification["paint"];
}

export function labelLayer({
  id,
  source,
  theme,
  size,
  soft = false,
  minzoom,
  filter,
  layout,
  paint,
}: LabelOptions): SymbolLayerSpecification {
  return {
    id,
    type: "symbol",
    source,
    ...(minzoom === undefined ? {} : { minzoom }),
    ...(filter === undefined ? {} : { filter }),
    layout: {
      "text-field": ["get", "name"],
      "text-font": [LABEL_FONT],
      "text-size": size,
      "text-max-width": 7,
      "text-padding": 3,
      ...layout,
    },
    paint: {
      "text-color": soft ? theme.labelSoft : theme.label,
      "text-halo-color": theme.halo,
      "text-halo-width": 1.4,
      "text-halo-blur": 0.4,
      ...paint,
    },
  };
}
