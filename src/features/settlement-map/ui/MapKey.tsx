import { RISK_COLORS, RISK_CLASSES } from "@/shared/assessment/assessment";
import type { MapTiles } from "@/shared/map/layers";
import styles from "./MapKey.module.css";

/** Haritanın üstünde duran açıklama: ekran görüntüsünde ve kâğıtta da renkler okunabilir kalır. */
export function MapKey({ tiles }: { readonly tiles: MapTiles }) {
  return (
    <div className={styles.key}>
      <p>Tahliye riski</p>
      <ul>
        {RISK_CLASSES.map((name) => (
          <li key={name}>
            <span className={styles.dot} style={{ background: RISK_COLORS[name] }} />
            {name}
          </li>
        ))}
        <li>
          <span className={styles.ring} style={{ borderColor: RISK_COLORS.none }} />
          Puan yok
        </li>
        {tiles.vegetation ? (
          <li>
            <span className={styles.forest} />
            Orman ve maki
          </li>
        ) : null}
      </ul>
      <p className={styles.size}>Büyük nokta: kalabalık yer</p>
    </div>
  );
}
