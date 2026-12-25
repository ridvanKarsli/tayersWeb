"use client";

import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  followContainerSize,
  loadMaplibre,
  redrawForPrint,
  type MapLibreModule,
  type Padding,
} from "./maplibre";

export interface MapSetup {
  readonly map: MapLibreMap;
  /** Haritanın örtülü kenarları; kâğıda yalnız görünen kısım basılır. */
  readonly covered?: () => Padding;
  /** Boyutu değişince kendini sığdıran harita; kâğıtta da öyle yapar. */
  readonly refitsOnResize?: boolean;
  /** Harita sökülürken çağrılır (açık pencere, süren animasyon). */
  readonly dispose?: () => void;
}

const nothing = (): Padding => ({ top: 0, right: 0, bottom: 0, left: 0 });

export interface MapHandle {
  readonly container: RefObject<HTMLDivElement | null>;
  /** Stili yüklenmiş harita; yüklenene kadar `null`. */
  readonly map: MapLibreMap | null;
  /** Tarayıcı haritayı çizemiyor (WebGL yok ya da kütüphane inemedi). */
  readonly failed: boolean;
  /** Haritanın bir verisi (karo, yol, çıkış) yüklenemedi. */
  readonly incomplete: boolean;
}

/**
 * Haritayı bileşen ekrana gelince bir kez kurar, bileşen kalkınca söker. Kütüphane yalnızca
 * tarayıcıda yüklenir; `create` sonraki çizimlerde yeniden çağrılmaz, değişen veri haritaya
 * bileşenin kendi efektleriyle yazılır.
 */
export function useMapLibre(
  create: (maplibre: MapLibreModule, container: HTMLElement) => MapSetup,
): MapHandle {
  const container = useRef<HTMLDivElement>(null);
  const setup = useRef(create);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [failed, setFailed] = useState(false);
  const [incomplete, setIncomplete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let remove = (): void => undefined;

    async function start(): Promise<void> {
      const maplibre = await loadMaplibre();
      const element = container.current;
      if (cancelled || !element) {
        return;
      }
      const created = setup.current(maplibre, element);
      const unobserve = followContainerSize(element, created.map);
      const stopPrinting = redrawForPrint(element, created.map, {
        covered: created.covered ?? nothing,
        refitsOnResize: created.refitsOnResize ?? false,
      });
      remove = () => {
        unobserve();
        stopPrinting();
        created.dispose?.();
        created.map.remove();
      };
      created.map.on("error", ({ error }) => {
        console.error("Harita verisi yüklenemedi:", error);
        if (!cancelled) {
          setIncomplete(true);
        }
      });
      created.map.on("load", () => {
        if (!cancelled) {
          setMap(created.map);
        }
      });
    }

    start().catch((error: unknown) => {
      console.error("Harita açılamadı:", error);
      if (!cancelled) {
        setFailed(true);
      }
    });
    return () => {
      cancelled = true;
      remove();
    };
  }, []);

  return { container, map, failed, incomplete };
}
