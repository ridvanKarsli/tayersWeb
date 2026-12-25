import type * as MapLibre from "maplibre-gl";
import type { Map as MapLibreMap } from "maplibre-gl";
import { LABEL_FONT } from "./labels";

/**
 * MapLibre'yi yalnızca tarayıcıda, ilk ihtiyaçta yükler (sunucu tarafı oluşturmada `window`
 * yoktur) ve worker adresini ayarlar. Worker dosyası derlemede `public/vendor/` altına kopyalanır
 * (scripts/copy-maplibre-worker.mjs).
 */
export const MAPLIBRE_WORKER_URL = "/vendor/maplibre-gl-worker.mjs";

export type MapLibreModule = typeof MapLibre;

let loading: Promise<MapLibreModule> | null = null;

export function loadMaplibre(): Promise<MapLibreModule> {
  loading ??= Promise.all([import("maplibre-gl"), loadLabelFont()]).then(([maplibre]) => {
    maplibre.setWorkerUrl(`${MAPLIBRE_WORKER_URL}?v=${maplibre.getVersion()}`);
    return maplibre;
  });
  return loading;
}

/**
 * Harita yazıları ilk çizildikleri yazı tipiyle önbelleğe girer. Türkçe harfler ayrı bir yazı tipi
 * dosyasındadır; harita kurulmadan yüklenmezse yedek yazı tipiyle çizilip öyle kalırlar.
 */
async function loadLabelFont(): Promise<void> {
  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.load(`600 16px "${LABEL_FONT}"`, "aığşİŞĞçöü").catch(() => undefined);
  }
}

/** Haritanın kenarlarında panelin ve düğmelerin örttüğü pay (piksel). */
export interface Padding {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

const PAPER_PX = { width: 700, height: 335 };
/** Kenara değen yer ve adı kâğıtta kesilmesin. */
const PAPER_FILL = 0.96;

interface PrintOptions {
  readonly covered: () => Padding;
  /** Harita boyutu değişince kendini sığdırıyor; görünümü ayrıca hesaplanmaz. */
  readonly refitsOnResize?: boolean;
}

/**
 * Yazdırırken haritayı kâğıdın eninde yeniden çizer: geniş ekrandaki görüntü küçültülseydi yazılar
 * okunmazdı. Baskıdan sonra ekrandaki görünüme döner.
 */
export function redrawForPrint(
  container: HTMLElement,
  map: MapLibreMap,
  { covered, refitsOnResize = false }: PrintOptions,
): () => void {
  let restore = (): void => undefined;
  const before = (): void => {
    const camera = { center: map.getCenter(), zoom: map.getZoom() };
    const { width, height } = container.getBoundingClientRect();
    const { left, right, top, bottom } = covered();
    const middle = map.unproject([(left + width - right) / 2, (top + height - bottom) / 2]);
    const shown = { width: width - left - right, height: height - top - bottom };
    const scale = Math.min(PAPER_PX.width / shown.width, PAPER_PX.height / shown.height);
    // Yanında örtülü pay olmayan harita ekrandaki eninde kalır: kâğıtta daha geniş bir alan açılsa
    // oranın karoları henüz inmemiş olurdu.
    const paperWidth =
      refitsOnResize || left + right > 0
        ? PAPER_PX.width
        : Math.min(PAPER_PX.width, Math.round(width * scale));
    container.style.width = `${paperWidth}px`;
    container.style.height = `${PAPER_PX.height}px`;
    map.resize();
    if (!refitsOnResize) {
      map.jumpTo({ center: middle, zoom: camera.zoom + Math.log2(scale * PAPER_FILL) });
    }
    map.redraw();
    restore = () => {
      container.style.width = "";
      container.style.height = "";
      map.resize();
      map.jumpTo(camera);
    };
  };
  const after = (): void => restore();
  window.addEventListener("beforeprint", before);
  window.addEventListener("afterprint", after);
  return () => {
    window.removeEventListener("beforeprint", before);
    window.removeEventListener("afterprint", after);
  };
}

/** Kullanıcı hareketi azaltmayı seçtiyse (işletim sistemi ayarı) harita geçişleri anlık olur. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

/**
 * Harita kabının boyutu değişince (yerleşim düzeni, yazı tipi, ekran döndürme) çizim alanını
 * yeniler. MapLibre yalnızca pencere boyutunu izler; kap ilk çizimde henüz boyutlanmamış
 * olabilir. Gözlemciyi kaldıran fonksiyonu döndürür.
 */
export function followContainerSize(
  container: HTMLElement,
  map: { resize: () => unknown },
): () => void {
  if (typeof ResizeObserver === "undefined") {
    return () => undefined;
  }
  const observer = new ResizeObserver(() => map.resize());
  observer.observe(container);
  return () => observer.disconnect();
}
