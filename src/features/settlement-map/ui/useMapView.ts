"use client";

import { useCallback, useEffect, useState } from "react";
import { NO_FILTER, viewFromParams, viewToParams, type MapView } from "../domain/mapFilter";
import type { ProvinceMap } from "../domain/provinceMap";

const START: MapView = { filter: NO_FILTER, selectedId: null, order: "risk" };

/**
 * Süzgeç ve seçim sayfa adresinde de durur: görünüm bağlantıyla paylaşılır, yenilenince ve
 * ayrıntı sayfasından geri dönünce korunur. Sunucu sayfayı süzgeçsiz çizer; adresteki görünüm
 * tarayıcıda uygulanır.
 */
export function useMapView(map: ProvinceMap): readonly [MapView, (view: MapView) => void] {
  const [view, setView] = useState<MapView>(START);

  useEffect(() => {
    const readAddress = (): void =>
      setView(viewFromParams(new URLSearchParams(window.location.search), map));
    readAddress();
    window.addEventListener("popstate", readAddress);
    return () => window.removeEventListener("popstate", readAddress);
  }, [map]);

  const change = useCallback(
    (next: MapView): void => {
      setView(next);
      const query = viewToParams(next, map).toString();
      const { pathname, hash } = window.location;
      window.history.replaceState(null, "", `${pathname}${query ? `?${query}` : ""}${hash}`);
    },
    [map],
  );
  return [view, change];
}
