"use client";

import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef, type ReactNode } from "react";
import type { SettlementPoint } from "@/shared/assessment/settlement";
import { mapAttribution } from "@/shared/map/attribution";
import { ResetControl } from "@/shared/map/controls";
import { exitLineLayers } from "@/shared/map/exits";
import { boundsOf, type Box } from "@/shared/map/geometry";
import { LAND_SOURCE, selectDistrict } from "@/shared/map/land";
import {
  addTileSources,
  layerOpacities,
  layerOpacity,
  presentLayers,
  type LayerKind,
  type MapTiles,
} from "@/shared/map/layers";
import { MapFrame } from "@/shared/map/MapFrame";
import { mapOptions } from "@/shared/map/mapOptions";
import { prefersReducedMotion, type Padding } from "@/shared/map/maplibre";
import { ROAD_LAYERS } from "@/shared/map/roads";
import { readMapTheme } from "@/shared/map/theme";
import { useMapLibre } from "@/shared/map/useMapLibre";
import type { ProvinceMap } from "../domain/provinceMap";
import {
  POINTS_BOTTOM_LAYER,
  provinceLayers,
  ROADS_SOURCE,
  settlementFeatures,
  SETTLEMENTS_SOURCE,
} from "./mapLayers";
import { listenToPoints } from "./pointEvents";
import { createPointPopup, type PointPopup } from "./pointPopup";

const SELECTED_ZOOM = 10.5;
const FADE_MS = 300;
const EXITS_SOURCE = "selected-exits";

/** Haritanın gezilebildiği pay (derece): komşu illerin çizildiği alanın dışına çıkılmaz. */
const ROAM_DEG = { lon: 2.5, lat: 1.2 };

/**
 * ProvinceMapView.module.css ile aynı ölçüler: geniş ekranda panel haritanın solunda durur
 * (1rem boşluk + 25rem panel); harita ili panelin sağındaki alana sığdırır.
 */
const PANEL_BREAKPOINT_PX = 832;
const PANEL_SPACE_PX = 16 + 400;

/** Haritanın kendisinin yüklediği katmanların adresleri (bu uygulamanın kendi adresleri). */
export interface MapUrls {
  readonly land: string;
  readonly roads: string;
  /** Yerleşimin çıkış yolları: `/{ilçe}/{yerleşim}` eklenir. */
  readonly exits: string;
}

export interface MapCanvasProps {
  readonly map: ProvinceMap;
  readonly urls: MapUrls;
  readonly tiles: MapTiles;
  readonly points: readonly SettlementPoint[];
  readonly selectedDistrict: string | null;
  readonly visibleLayers: ReadonlySet<LayerKind>;
  readonly showRoads: boolean;
  readonly selected: SettlementPoint | null;
  /** Listede üzerine gelinen yerleşim. */
  readonly highlightedId: number | null;
  readonly onSelect: (id: number | null) => void;
  readonly children?: ReactNode;
}

function fitPadding(width: number): Padding {
  const buttons = 2.5 * parseFloat(getComputedStyle(document.documentElement).fontSize);
  return width >= PANEL_BREAKPOINT_PX
    ? { top: 28, right: 200, bottom: 40, left: PANEL_SPACE_PX + 28 }
    : { top: 16, right: buttons + 22, bottom: 132, left: 16 };
}

/** İl haritası. Veri değişince yalnızca kaynaklar güncellenir; harita yeniden kurulmaz. */
export function MapCanvas(props: MapCanvasProps) {
  const { map: data, urls, tiles, points, selectedDistrict, selected, highlightedId } = props;
  const { visibleLayers, showRoads, children } = props;
  const { bounds } = data.province;
  const provinceBox: Box = [bounds.west, bounds.south, bounds.east, bounds.north];
  const onSelect = useRef(props.onSelect);
  const popup = useRef<PointPopup | null>(null);

  useEffect(() => {
    onSelect.current = props.onSelect;
  }, [props.onSelect]);

  const handle = useMapLibre((maplibre, element) => {
    const theme = readMapTheme(element);
    const created = new maplibre.Map({
      ...mapOptions(element, theme, `${data.province.name} haritası`),
      bounds: provinceBox,
      fitBoundsOptions: { padding: fitPadding(element.clientWidth) },
      maxZoom: 15,
      // Telefonda harita sayfanın arasındadır: tek parmak sayfayı kaydırır.
      cooperativeGestures:
        window.matchMedia?.("(pointer: coarse) and (max-width: 52rem)").matches === true,
    });
    created.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
    created.addControl(new ResetControl(() => fit(created, provinceBox)), "top-right");
    created.addControl(new maplibre.ScaleControl({ unit: "metric" }), "top-right");
    created.addControl(
      new maplibre.AttributionControl({
        compact: false,
        customAttribution: mapAttribution(data.updatedAt),
      }),
      "bottom-right",
    );
    popup.current = createPointPopup(maplibre, created, data.province.slug, () => {
      created.getCanvas().focus({ preventScroll: true });
      onSelect.current(null);
    });
    created.on("load", () => {
      limitRoaming(created, provinceBox);
      created.addSource(LAND_SOURCE, { type: "geojson", data: urls.land });
      created.addSource(ROADS_SOURCE, { type: "geojson", data: urls.roads });
      created.addSource(SETTLEMENTS_SOURCE, {
        type: "geojson",
        data: settlementFeatures([], null),
      });
      addTileSources(created, tiles);
      for (const layer of provinceLayers({
        theme,
        tiles: presentLayers(tiles),
        opacities: layerOpacities(element),
        fadeMs: prefersReducedMotion() ? 0 : FADE_MS,
      })) {
        created.addLayer(layer);
      }
    });
    listenToPoints(maplibre, created, data.settlements, (id) => onSelect.current(id));
    return {
      map: created,
      covered: () => fitPadding(element.clientWidth),
      dispose: () => popup.current?.hide(),
    };
  });
  const { map } = handle;

  useEffect(() => {
    map
      ?.getSource<GeoJSONSource>(SETTLEMENTS_SOURCE)
      ?.setData(settlementFeatures(points, selected?.id ?? null));
  }, [map, points, selected]);

  useEffect(() => {
    if (!map) {
      return;
    }
    const opacities = layerOpacities(map.getContainer());
    for (const kind of presentLayers(tiles)) {
      const shown = kind === "water" || visibleLayers.has(kind);
      map.setPaintProperty(kind, "raster-opacity", shown ? layerOpacity(kind, opacities[kind]) : 0);
    }
    for (const [layer, opacity] of ROAD_LAYERS) {
      map.setPaintProperty(layer, "line-opacity", showRoads ? opacity : 0);
    }
  }, [map, tiles, visibleLayers, showRoads]);

  useEffect(() => {
    if (!map) {
      return;
    }
    selectDistrict(map, selectedDistrict);
    const inDistrict = data.settlements.filter((point) => point.districtSlug === selectedDistrict);
    fit(map, boxOf(inDistrict) ?? boxOfProvince(data));
  }, [map, data, selectedDistrict]);

  useEffect(() => {
    if (!map || highlightedId === null) {
      return undefined;
    }
    const feature = { source: SETTLEMENTS_SOURCE, id: highlightedId };
    map.setFeatureState(feature, { hover: true });
    return () => {
      // Sayfadan çıkılırken harita daha önce kaldırılmış olabilir.
      if (map.getSource(SETTLEMENTS_SOURCE)) {
        map.setFeatureState(feature, { hover: false });
      }
    };
  }, [map, highlightedId]);

  useEffect(() => {
    if (!map || !selected) {
      popup.current?.hide();
      return undefined;
    }
    popup.current?.show(selected);
    map.easeTo({
      center: [selected.lon, selected.lat],
      zoom: Math.max(map.getZoom(), SELECTED_ZOOM),
      padding: fitPadding(map.getContainer().clientWidth),
      duration: prefersReducedMotion() ? 0 : 700,
    });
    return showExits(map, urls.exits, selected);
  }, [map, selected, urls]);

  return <MapFrame handle={handle}>{children}</MapFrame>;
}

function boxOfProvince({ province: { bounds } }: ProvinceMap): Box {
  return [bounds.west, bounds.south, bounds.east, bounds.north];
}

function boxOf(points: readonly SettlementPoint[]): Box | null {
  return boundsOf(points.map(({ lon, lat }) => ({ type: "Point", coordinates: [lon, lat] })));
}

function fit(map: MapLibreMap, box: Box): void {
  map.fitBounds(box, {
    padding: fitPadding(map.getContainer().clientWidth),
    duration: prefersReducedMotion() ? 0 : 600,
  });
}

/** Harita parmakla sürüklenirken ilden kopup boş bir yere gitmesin. */
function limitRoaming(map: MapLibreMap, [west, south, east, north]: Box): void {
  map.setMinZoom(map.getZoom() - 1);
  map.setMaxBounds([
    [west - ROAM_DEG.lon, south - ROAM_DEG.lat],
    [east + ROAM_DEG.lon, north + ROAM_DEG.lat],
  ]);
}

/** Seçili yerleşimin çıkış yollarını çizer; dönen fonksiyon kaldırır. */
function showExits(map: MapLibreMap, baseUrl: string, point: SettlementPoint): () => void {
  const count = point.nodeDisjointExits ?? 0;
  if (count === 0) {
    return () => undefined;
  }
  const layers = Array.from({ length: count }, (_, index) => index + 1).flatMap((number) =>
    exitLineLayers({
      id: `selected-exit-${number}`,
      source: EXITS_SOURCE,
      number,
      count,
      filter: ["==", ["get", "number"], number],
    }),
  );
  map.addSource(EXITS_SOURCE, {
    type: "geojson",
    data: `${baseUrl}/${point.districtSlug}/${point.slug}`,
  });
  for (const layer of layers) {
    map.addLayer(layer, POINTS_BOTTOM_LAYER);
  }
  return () => {
    // Bileşen sökülürken harita daha önce kaldırılmış olabilir.
    if (!map.getSource(EXITS_SOURCE)) {
      return;
    }
    for (const { id } of layers) {
      map.removeLayer(id);
    }
    map.removeSource(EXITS_SOURCE);
  };
}
