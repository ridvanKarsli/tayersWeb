"use client";

import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef } from "react";
import { mapAttribution } from "@/shared/map/attribution";
import { MapFrame } from "@/shared/map/MapFrame";
import { mapOptions } from "@/shared/map/mapOptions";
import type { Padding } from "@/shared/map/maplibre";
import { readMapTheme } from "@/shared/map/theme";
import { useMapLibre } from "@/shared/map/useMapLibre";
import type { OverviewMetric, ProvinceOverview } from "../domain/overview";
import {
  nameFeatures,
  NAMES_SOURCE,
  overviewLayers,
  PROVINCE_FILL_LAYER,
  PROVINCES_SOURCE,
  stepOf,
} from "./overviewLayers";

const TURKEY: [number, number, number, number] = [25.6, 35.8, 44.9, 42.2];

/**
 * Geniş ekranda panel haritanın solunu örter; Türkiye panelin sağına sığdırılır. Ölçüler
 * TurkeyOverview.module.css ile aynıdır: panel 76rem'lik sayfa sütununun soluna oturur.
 */
const PANEL_BREAKPOINT_PX = 832;
const PAGE_COLUMN_PX = 1216;
const GUTTER_PX = 24;
const PANEL_WIDTH_PX = 416;

function fitPadding(width: number): Padding {
  if (width < PANEL_BREAKPOINT_PX) {
    return { top: 6, right: 6, bottom: 22, left: 6 };
  }
  const panelLeft = Math.max(GUTTER_PX, (width - PAGE_COLUMN_PX) / 2 + GUTTER_PX);
  return { top: 24, right: 24, bottom: 32, left: panelLeft + PANEL_WIDTH_PX + GUTTER_PX };
}

export interface OverviewMapProps {
  readonly provinces: readonly ProvinceOverview[];
  /** İl sınırlarının (GeoJSON) adresi. */
  readonly boundariesUrl: string;
  readonly calculatedAt: Date | null;
  readonly metric: OverviewMetric;
  readonly active: string | null;
  /** Fare ile üzerine gelinen il; harita dışında `null`. */
  readonly onHover: (slug: string | null) => void;
  readonly onPick: (slug: string) => void;
}

/**
 * İllerin seçilen ölçüye göre boyandığı harita. Harita kaydırılmaz ve büyütülmez: sayfa üstünden
 * kaydırılabilir kalır. Klavyeyle kullananlar için aynı iller aşağıdaki listededir.
 */
export function OverviewMap({
  provinces,
  boundariesUrl,
  calculatedAt,
  metric,
  active,
  onHover,
  onPick,
}: OverviewMapProps) {
  const handlers = useRef({ onHover, onPick });
  useEffect(() => {
    handlers.current = { onHover, onPick };
  }, [onHover, onPick]);

  const handle = useMapLibre((maplibre, element) => {
    const theme = readMapTheme(element);
    const created = new maplibre.Map({
      ...mapOptions(
        element,
        theme,
        "Türkiye özet haritası; aynı bilgiler aşağıdaki il listesindedir",
      ),
      bounds: TURKEY,
      fitBoundsOptions: { padding: fitPadding(element.clientWidth) },
      interactive: false,
      renderWorldCopies: false,
    });
    created.addControl(
      new maplibre.AttributionControl({
        compact: false,
        customAttribution: mapAttribution(calculatedAt),
      }),
      "bottom-right",
    );
    const fit = (): void => {
      created.fitBounds(TURKEY, {
        padding: fitPadding(created.getContainer().clientWidth),
        animate: false,
      });
    };
    created.on("resize", fit);
    created.on("load", () => {
      fit();
      created.addSource(PROVINCES_SOURCE, {
        type: "geojson",
        data: boundariesUrl,
        promoteId: "slug",
      });
      created.addSource(NAMES_SOURCE, { type: "geojson", data: nameFeatures([], metric) });
      for (const layer of overviewLayers(theme)) {
        created.addLayer(layer);
      }
    });
    listen(created, handlers);
    return { map: created, refitsOnResize: true };
  });
  const { map } = handle;

  useEffect(() => {
    if (!map) {
      return;
    }
    for (const province of provinces) {
      const feature = { source: PROVINCES_SOURCE, id: province.slug };
      map.setFeatureState(feature, { step: stepOf(province, metric) });
    }
    map.getSource<GeoJSONSource>(NAMES_SOURCE)?.setData(nameFeatures(provinces, metric));
  }, [map, provinces, metric]);

  useEffect(() => {
    if (!map || active === null) {
      return undefined;
    }
    const feature = { source: PROVINCES_SOURCE, id: active };
    map.setFeatureState(feature, { hover: true });
    return () => {
      // Sayfadan çıkılırken harita daha önce kaldırılmış olabilir.
      if (map.getSource(PROVINCES_SOURCE)) {
        map.setFeatureState(feature, { hover: false });
      }
    };
  }, [map, active]);

  return <MapFrame handle={handle} />;
}

function listen(
  map: MapLibreMap,
  handlers: { readonly current: Pick<OverviewMapProps, "onHover" | "onPick"> },
): void {
  type LayerEvent = { features?: readonly { properties: Record<string, unknown> }[] };
  const slugOf = (event: LayerEvent): string | null => {
    const slug = event.features?.[0]?.properties["slug"];
    return typeof slug === "string" ? slug : null;
  };
  map.on("mousemove", PROVINCE_FILL_LAYER, (event) => {
    map.getCanvas().style.cursor = "pointer";
    handlers.current.onHover(slugOf(event));
  });
  map.on("mouseleave", PROVINCE_FILL_LAYER, () => {
    map.getCanvas().style.cursor = "";
    handlers.current.onHover(null);
  });
  map.on("click", PROVINCE_FILL_LAYER, (event) => {
    const slug = slugOf(event);
    if (slug) {
      handlers.current.onPick(slug);
    }
  });
}
