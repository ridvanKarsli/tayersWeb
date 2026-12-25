import type { MapOptions } from "maplibre-gl";
import { baseStyle } from "./baseStyle";
import type { MapTheme } from "./theme";

/** Kütüphanenin düğme ve uyarı yazıları. */
const TURKISH_TEXTS = {
  "AttributionControl.ToggleAttribution": "Harita kaynağını göster ya da gizle",
  "NavigationControl.ZoomIn": "Yakınlaştır",
  "NavigationControl.ZoomOut": "Uzaklaştır",
  "Popup.Close": "Kapat",
  "CooperativeGesturesHandler.WindowsHelpText": "Yakınlaştırmak için Ctrl tuşuna basıp kaydırın",
  "CooperativeGesturesHandler.MacHelpText": "Yakınlaştırmak için ⌘ tuşuna basıp kaydırın",
  "CooperativeGesturesHandler.MobileHelpText": "Haritayı iki parmağınızla gezdirin",
};

/** Bütün haritaların ortak ayarları: kuzey hep yukarıda, yazılar Türkçe. */
export function mapOptions(
  container: HTMLElement,
  theme: MapTheme,
  /** Haritanın ekran okuyucudaki adı. */
  title: string,
): Pick<
  MapOptions,
  | "container"
  | "style"
  | "attributionControl"
  | "dragRotate"
  | "touchPitch"
  | "locale"
  | "canvasContextAttributes"
  | "fadeDuration"
> {
  return {
    container,
    style: baseStyle(theme),
    attributionControl: false,
    dragRotate: false,
    touchPitch: false,
    locale: { ...TURKISH_TEXTS, "Map.Title": title },
    // Yazılar geçişsiz belirir: baskıdan hemen önceki çizimde de görünürler.
    fadeDuration: 0,
    // Sayfa yazdırılırken haritanın son görüntüsü tuvalde kalmalıdır.
    canvasContextAttributes: { preserveDrawingBuffer: true },
  };
}
