"use client";

import type { GeoJSONSource, Map as MapLibreMap, Popup } from "maplibre-gl";
import { useEffect } from "react";
import { mapAttribution } from "@/shared/map/attribution";
import { ResetControl } from "@/shared/map/controls";
import { distanceM } from "@/shared/lib/distance";
import { boundsOf } from "@/shared/map/geometry";
import { LAND_SOURCE } from "@/shared/map/land";
import { addTileSources, layerOpacities, presentLayers, type MapTiles } from "@/shared/map/layers";
import { MapFrame } from "@/shared/map/MapFrame";
import { mapOptions } from "@/shared/map/mapOptions";
import { prefersReducedMotion } from "@/shared/map/maplibre";
import { readMapTheme } from "@/shared/map/theme";
import { useMapLibre } from "@/shared/map/useMapLibre";
import { calculatedAt, type ExitRoute, type SettlementDetail } from "../domain/settlementDetail";
import {
  addDetailSources,
  animateExits,
  detailLayers,
  emphasizeExit,
  FIRE_LAYER,
  settlementPoint,
  SURROUNDINGS_SOURCE,
} from "./detailLayers";
import { EXIT_ENDS, exitEndImages, exitEnds } from "./exitEnds";
import { firePopupContent } from "./firePopup";

/** Uç işaretleri ve yerleşim, kenara sıkışmasın ve sağdaki düğmelerin altında kalmasın. */
function fitOptions(width: number) {
  const buttons = 2.5 * parseFloat(getComputedStyle(document.documentElement).fontSize);
  const [left, right] = isNarrow(width) ? [44, buttons + 28] : [110, 110];
  return { padding: { top: 48, right, bottom: 48, left }, maxZoom: 14 };
}

/** Çizimin üstünde ve altında kalan boşluk; kâğıtta harita sayfanın enini doldursun diye kırpılır. */
const EMPTY_EDGES = { top: 32, right: 0, bottom: 32, left: 0 };

const isNarrow = (width: number): boolean => width < 600;

/** Haritanın kendisinin yüklediği katmanların adresleri (bu uygulamanın kendi adresleri). */
export interface DetailMapUrls {
  readonly land: string;
  readonly surroundings: string;
}

export interface DetailMapProps {
  readonly detail: SettlementDetail;
  readonly urls: DetailMapUrls;
  readonly tiles: MapTiles;
  /** Tabloda üzerine gelinen çıkış. */
  readonly activeExit: number | null;
}

/** Yerleşimin haritası: alanı, her çıkış yolu ayrı renkte, kritik kavşaklar, geçmiş yangınlar. */
export function DetailMap({ detail, urls, tiles, activeExit }: DetailMapProps) {
  const exits = detail.access?.exits ?? [];

  const handle = useMapLibre((maplibre, element) => {
    const theme = readMapTheme(element);
    const box = boundsOf([
      detail.settlement.footprint,
      settlementPoint(detail),
      ...exits.map((exit) => exit.geometry),
    ]);
    const map = new maplibre.Map({
      ...mapOptions(element, theme, `${detail.settlement.name} çıkış yolları haritası`),
      ...(box ? { bounds: box, fitBoundsOptions: fitOptions(element.clientWidth) } : {}),
      // Harita sayfanın ortasındadır: tek parmak ve tekerlek sayfayı kaydırır.
      cooperativeGestures: true,
    });
    map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(
      new ResetControl(() => {
        if (box) {
          map.fitBounds(box, {
            ...fitOptions(element.clientWidth),
            duration: prefersReducedMotion() ? 0 : 500,
          });
        }
      }),
      "top-right",
    );
    map.addControl(new maplibre.ScaleControl({ unit: "metric" }), "top-left");
    map.addControl(
      new maplibre.AttributionControl({
        compact: false,
        customAttribution: mapAttribution(calculatedAt(detail)),
      }),
    );

    let stopDrawing = (): void => undefined;
    map.on("load", () => {
      const animate = !prefersReducedMotion() && exits.length > 0;
      map.addSource(LAND_SOURCE, { type: "geojson", data: urls.land });
      map.addSource(SURROUNDINGS_SOURCE, { type: "geojson", data: urls.surroundings });
      addTileSources(map, tiles);
      addDetailSources(map, detail);
      for (const { id, image, options } of exitEndImages()) {
        map.addImage(id, image, options);
      }
      groupExitEnds(map, exits);
      for (const layer of detailLayers({
        theme,
        tiles: presentLayers(tiles),
        opacities: layerOpacities(element),
        exits,
        drawn: animate ? 0 : 1,
        narrow: isNarrow(element.clientWidth),
      })) {
        map.addLayer(layer);
      }
      if (animate) {
        stopDrawing = animateExits(map, exits);
      }
    });
    const popup = new maplibre.Popup({ offset: 10, maxWidth: "270px" });
    showFireOnClick(map, popup, detail);
    return {
      map,
      covered: () => EMPTY_EDGES,
      dispose: () => {
        stopDrawing();
        popup.remove();
      },
    };
  });
  const { map } = handle;

  useEffect(() => {
    if (map) {
      emphasizeExit(map, detail.access?.exits ?? [], activeExit);
    }
  }, [map, detail, activeExit]);

  return <MapFrame handle={handle} />;
}

/** Uçlar, işaretleri ekranda birbirine değdikçe toplanır, harita yakınlaştıkça ayrılır. */
function groupExitEnds(map: MapLibreMap, exits: readonly ExitRoute[]): void {
  let shown = "";
  const update = (): void => {
    const ends = exitEnds(exits, map.getZoom());
    const names = ends.features.map(({ properties }) => properties.name).join(" ");
    if (names !== shown) {
      shown = names;
      map.getSource<GeoJSONSource>(EXIT_ENDS)?.setData(ends);
    }
  };
  update();
  map.on("zoom", update);
}

function showFireOnClick(map: MapLibreMap, popup: Popup, detail: SettlementDetail): void {
  const { settlement, nearbyFires } = detail;
  const dates = (nearbyFires?.features ?? []).map((fire) => fire.properties.date);
  map.on("click", FIRE_LAYER, (event) => {
    const feature = event.features?.[0];
    const date: unknown = feature?.properties["date"];
    if (feature?.geometry.type === "Point" && typeof date === "string") {
      const [lon = 0, lat = 0] = feature.geometry.coordinates;
      const content = firePopupContent({
        date,
        distanceM: distanceM([lon, lat], [settlement.lon, settlement.lat]),
        sameDay: dates.filter((day) => day === date).length,
      });
      popup.setLngLat([lon, lat]).setDOMContent(content).addTo(map);
    }
  });
  map.on("mouseenter", FIRE_LAYER, () => {
    map.getCanvas().style.cursor = "pointer";
  });
  map.on("mouseleave", FIRE_LAYER, () => {
    map.getCanvas().style.cursor = "";
  });
}
