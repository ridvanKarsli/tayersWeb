"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { formatCount, formatDate } from "@/shared/lib/format";
import { NO_TILES, type LayerKind, type MapTiles } from "@/shared/map/layers";
import { Tabs } from "@/shared/ui/Tabs";
import { matchesFilter, toggled } from "../domain/mapFilter";
import type { ProvinceMap } from "../domain/provinceMap";
import { DistrictTable } from "./DistrictTable";
import { FilterPanel } from "./FilterPanel";
import { LayerSwitches } from "./LayerSwitches";
import { MapCanvas, type MapUrls } from "./MapCanvas";
import { MapKey } from "./MapKey";
import { describeFilter } from "./mapText";
import styles from "./ProvinceMapView.module.css";
import { SearchBox } from "./SearchBox";
import { SelectedPlace } from "./SelectedPlace";
import { SettlementList } from "./SettlementList";
import { useMapView } from "./useMapView";

export interface ProvinceMapViewProps {
  readonly map: ProvinceMap;
  readonly urls: MapUrls;
  readonly tiles?: MapTiles;
}

const ALL_LAYERS: ReadonlySet<LayerKind> = new Set(["vegetation", "relief"]);

/** İl haritası sayfası: solda arama, öncelik listesi ve süzgeçler, sağda harita. */
export function ProvinceMapView({ map, urls, tiles = NO_TILES }: ProvinceMapViewProps) {
  const [view, setView] = useMapView(map);
  const [visibleLayers, setVisibleLayers] = useState(ALL_LAYERS);
  const [showRoads, setShowRoads] = useState(true);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const mapSection = useRef<HTMLElement>(null);
  const { filter, selectedId } = view;

  const visible = useMemo(
    () => map.settlements.filter((point) => matchesFilter(point, filter)),
    [map.settlements, filter],
  );
  const selected = useMemo(
    () => map.settlements.find((point) => point.id === selectedId) ?? null,
    [map.settlements, selectedId],
  );
  // Süzgecin gizlediği bir yer aranıp seçildiğinde haritada görünür.
  const onMap = useMemo(
    () => (selected && !visible.includes(selected) ? [...visible, selected] : visible),
    [visible, selected],
  );
  const select = (id: number | null): void => setView({ ...view, selectedId: id });
  const showOnMap = (id: number): void => {
    select(id);
    // Dar ekranda harita listenin üstünde kalır.
    mapSection.current?.scrollIntoView({ block: "nearest" });
  };
  const total = filter.hamlets ? map.settlements.length : map.province.settlementCount;
  const filterText = describeFilter(filter, map);

  return (
    <div className={styles.layout}>
      <header className={styles.head}>
        <nav aria-label="Konum" className={styles.breadcrumb}>
          <Link href="/">Türkiye</Link>
        </nav>
        <h1 className={styles.title}>{map.province.name}</h1>
        <p className={styles.summary} role="status">
          {filterText
            ? `${formatCount(visible.length)} / ${formatCount(total)} yerleşim gösteriliyor: ${filterText}`
            : `${formatCount(total)} ${filter.hamlets ? "köy, mahalle, mezra ve yayla" : "köy ve mahalle"}`}
        </p>
        <div className={styles.search}>
          <SearchBox
            settlements={map.settlements}
            selected={selected}
            onPick={(point) => select(point?.id ?? null)}
          />
        </div>
        <SelectedPlace point={selected} provinceSlug={map.province.slug} />
      </header>

      <section ref={mapSection} className={styles.map}>
        <MapCanvas
          map={map}
          urls={urls}
          tiles={tiles}
          points={onMap}
          selectedDistrict={filter.districtSlug}
          visibleLayers={visibleLayers}
          showRoads={showRoads}
          selected={selected}
          highlightedId={highlightedId}
          onSelect={select}
        >
          <MapKey tiles={tiles} />
        </MapCanvas>
      </section>

      <section className={styles.tools} aria-label="Liste ve süzgeçler">
        <Tabs
          label="Görünüm"
          tabs={[
            {
              id: "liste",
              label: "Öncelik listesi",
              content: (
                <SettlementList
                  provinceSlug={map.province.slug}
                  points={visible}
                  order={view.order}
                  onOrder={(order) => setView({ ...view, order })}
                  selectedId={selectedId}
                  onHighlight={setHighlightedId}
                  onShow={showOnMap}
                />
              ),
            },
            {
              id: "suzgec",
              label: "Süzgeç",
              content: (
                <>
                  <FilterPanel
                    districts={map.districts}
                    settlements={map.settlements}
                    filter={filter}
                    onChange={(next) => setView({ ...view, filter: next })}
                  />
                  <LayerSwitches
                    tiles={tiles}
                    visible={visibleLayers}
                    roads={showRoads}
                    onToggle={(kind) => setVisibleLayers((shown) => toggled(shown, kind))}
                    onToggleRoads={() => setShowRoads((shown) => !shown)}
                  />
                </>
              ),
            },
            {
              id: "ilceler",
              label: "İlçeler",
              content: (
                <DistrictTable
                  districts={map.districts}
                  settlements={map.settlements}
                  selectedSlug={filter.districtSlug}
                  onSelect={(districtSlug) =>
                    setView({ ...view, filter: { ...filter, districtSlug } })
                  }
                />
              ),
            },
          ]}
        />
        <p className={styles.note}>
          Bu bir ön taramadır{map.updatedAt ? `; son hesap ${formatDate(map.updatedAt)}` : null}.
          Afet anında AFAD ve 112&apos;nin talimatları geçerlidir.{" "}
          <Link href="/yontem">Nasıl hesaplanıyor?</Link>
        </p>
      </section>
    </div>
  );
}
