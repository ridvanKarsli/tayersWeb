import type { Map as MapLibreMap, Popup } from "maplibre-gl";
import type { SettlementPoint } from "@/shared/assessment/settlement";
import type { MapLibreModule } from "@/shared/map/maplibre";
import { popupContent } from "./popupContent";

export interface PointPopup {
  readonly show: (point: SettlementPoint) => void;
  readonly hide: () => void;
}

/**
 * Seçili yerleşimin penceresi. `onUserClose` yalnızca ziyaretçi pencereyi kapatınca çağrılır;
 * seçim değiştiği için kapanan pencere yeni seçimi silmez.
 */
export function createPointPopup(
  maplibre: MapLibreModule,
  map: MapLibreMap,
  provinceSlug: string,
  onUserClose: () => void,
): PointPopup {
  let open: Popup | null = null;

  function hide(): void {
    const popup = open;
    open = null;
    popup?.remove();
  }

  return {
    show(point) {
      hide();
      const popup = new maplibre.Popup({
        closeOnClick: false,
        focusAfterOpen: false,
        maxWidth: "300px",
        offset: 16,
      })
        .setLngLat([point.lon, point.lat])
        .setDOMContent(popupContent(point, provinceSlug))
        .addTo(map);
      popup.on("close", () => {
        if (open === popup) {
          open = null;
          onUserClose();
        }
      });
      open = popup;
    },
    hide,
  };
}
