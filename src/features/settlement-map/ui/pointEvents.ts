import type { Map as MapLibreMap, MapMouseEvent, Popup } from "maplibre-gl";
import type { SettlementPoint } from "@/shared/assessment/settlement";
import { NEIGHBOR_LAYER } from "@/shared/map/land";
import type { MapLibreModule } from "@/shared/map/maplibre";
import { SETTLEMENT_LAYER } from "./mapLayers";
import { hintContent, neighborContent } from "./popupContent";

/** Noktanın çevresinde sayılan pay (piksel): parmak fareden kalındır. */
const TOUCH_TOLERANCE_PX = 22;
const MOUSE_TOLERANCE_PX = 6;

/**
 * Noktalara dokunma ve üzerine gelme. Dokunuş tam noktaya denk gelmese de paydaki en yakın nokta
 * seçilir; boş yere dokunmak seçimi kaldırır. Komşu ile dokununca o ilin bağlantısı açılır.
 */
export function listenToPoints(
  maplibre: MapLibreModule,
  map: MapLibreMap,
  settlements: readonly SettlementPoint[],
  onPick: (id: number | null) => void,
): void {
  const canHover = window.matchMedia?.("(hover: hover)").matches === true;
  const tolerance = canHover ? MOUSE_TOLERANCE_PX : TOUCH_TOLERANCE_PX;

  map.on("click", (event) => {
    const id = nearestPoint(map, event, tolerance);
    onPick(id);
    const neighbor = id === null ? neighborAt(map, event) : null;
    if (neighbor) {
      new maplibre.Popup({ focusAfterOpen: false, offset: 4 })
        .setLngLat(event.lngLat)
        .setDOMContent(neighborContent(neighbor.name, neighbor.slug))
        .addTo(map);
    }
  });

  if (canHover) {
    showHints(maplibre, map, new Map(settlements.map((point) => [point.id, point])));
  }
}

function showHints(
  maplibre: MapLibreModule,
  map: MapLibreMap,
  byId: ReadonlyMap<number, SettlementPoint>,
): void {
  let shown: { readonly id: number; readonly popup: Popup } | null = null;
  const hide = (): void => {
    shown?.popup.remove();
    shown = null;
  };
  map.on("mousemove", (event) => {
    const id = nearestPoint(map, event, MOUSE_TOLERANCE_PX);
    const point = id === null ? undefined : byId.get(id);
    map.getCanvas().style.cursor = point || neighborAt(map, event) ? "pointer" : "";
    if (point?.id === shown?.id) {
      return;
    }
    hide();
    if (point) {
      const popup = new maplibre.Popup({
        className: "tayers-hint-popup",
        closeButton: false,
        closeOnClick: false,
        focusAfterOpen: false,
        offset: 12,
      })
        .setLngLat([point.lon, point.lat])
        .setDOMContent(hintContent(point))
        .addTo(map);
      shown = { id: point.id, popup };
    }
  });
  map.on("mouseout", hide);
  map.on("click", hide);
}

function nearestPoint(map: MapLibreMap, event: MapMouseEvent, tolerance: number): number | null {
  if (!map.getLayer(SETTLEMENT_LAYER)) {
    return null;
  }
  const { x, y } = event.point;
  const found = map.queryRenderedFeatures(
    [
      [x - tolerance, y - tolerance],
      [x + tolerance, y + tolerance],
    ],
    { layers: [SETTLEMENT_LAYER] },
  );
  let nearest: { readonly id: number; readonly distance: number } | null = null;
  for (const { geometry, properties } of found) {
    const id: unknown = properties["id"];
    if (geometry.type !== "Point" || typeof id !== "number") {
      continue;
    }
    const [lon = 0, lat = 0] = geometry.coordinates;
    const at = map.project([lon, lat]);
    const distance = Math.hypot(at.x - x, at.y - y);
    if (!nearest || distance < nearest.distance) {
      nearest = { id, distance };
    }
  }
  return nearest?.id ?? null;
}

function neighborAt(
  map: MapLibreMap,
  event: MapMouseEvent,
): { readonly name: string; readonly slug: string } | null {
  if (!map.getLayer(NEIGHBOR_LAYER)) {
    return null;
  }
  const [hit] = map.queryRenderedFeatures(event.point, { layers: [NEIGHBOR_LAYER] });
  const name: unknown = hit?.properties["name"];
  const slug: unknown = hit?.properties["slug"];
  return typeof name === "string" && typeof slug === "string" ? { name, slug } : null;
}
