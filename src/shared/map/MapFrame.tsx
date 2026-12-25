import type { ReactNode } from "react";
import styles from "./MapFrame.module.css";
import type { MapHandle } from "./useMapLibre";

export interface MapFrameProps {
  readonly handle: MapHandle;
  /** Haritanın üstünde duranlar (lejant, özet). */
  readonly children?: ReactNode;
}

/** Haritanın kabı: yüklenirken ve açılamadığında ne olduğunu yazar. */
export function MapFrame({
  handle: { container, map, failed, incomplete },
  children,
}: MapFrameProps) {
  return (
    <div className={styles.frame}>
      <div ref={container} className={styles.canvas} />
      {map ? null : (
        <p className={styles.message} role="status">
          {failed
            ? "Harita bu tarayıcıda açılamadı. Aynı bilgiler sayfadaki listede ve tablolarda var."
            : "Harita yükleniyor…"}
        </p>
      )}
      {/* Kutu hep durur: ekran okuyucular sonradan eklenen kutuyu değil, içine yazılan metni duyurur. */}
      <div role="status">
        {map && incomplete ? (
          <p className={`${styles.message} ${styles.incomplete}`}>
            Haritanın bir bölümü yüklenemedi; haritada görünmeyen bir bilgi gerçekte var olabilir.
            Sayfayı yenileyin.
          </p>
        ) : null}
      </div>
      {children}
    </div>
  );
}
