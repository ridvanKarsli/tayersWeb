import type { MapTiles } from "@/shared/map/layers";
import { exitColor } from "@/shared/map/exits";
import { hasCriticalPoints, type SettlementDetail } from "../domain/settlementDetail";
import { CRITICAL_COLOR, FIRE_COLOR } from "./detailLayers";
import styles from "./MapLegend.module.css";

/** Yalnızca haritada gerçekten çizilenler açıklanır. */
export function MapLegend({
  detail,
  tiles,
}: {
  readonly detail: SettlementDetail;
  readonly tiles: MapTiles;
}) {
  const exits = detail.access?.exits ?? [];
  return (
    <ul className={styles.legend} aria-label="Harita açıklaması">
      {exits.length > 0 ? (
        <li>
          <span aria-hidden="true" className={styles.lines}>
            {exits.slice(0, 3).map(({ number }) => (
              <span key={number} style={{ background: exitColor(number) }} />
            ))}
          </span>
          Açık alana giden yollar
        </li>
      ) : null}
      {exits.some((exit) => exit.trackGeometry) ? (
        <li>
          <span aria-hidden="true" className={styles.track} />
          Stabilize ya da toprak kesim
        </li>
      ) : null}
      {hasCriticalPoints(detail.access) ? (
        <li>
          <span
            aria-hidden="true"
            className={styles.critical}
            style={{ borderColor: CRITICAL_COLOR }}
          />
          Kapanırsa köyü kesen kavşak ve yol
        </li>
      ) : null}
      {detail.settlement.footprint ? (
        <li>
          <span aria-hidden="true" className={styles.area} />
          Yerleşim alanı
        </li>
      ) : null}
      {(detail.nearbyFires?.features.length ?? 0) > 0 ? (
        <li>
          <span aria-hidden="true" style={{ color: FIRE_COLOR }}>
            ▲
          </span>
          Uydunun gördüğü yangın (dokununca günü yazar)
        </li>
      ) : null}
      {tiles.vegetation ? (
        <li>
          <span aria-hidden="true" className={styles.forest} />
          Orman ve maki
        </li>
      ) : null}
    </ul>
  );
}
