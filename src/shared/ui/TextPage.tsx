import type { ReactNode } from "react";
import styles from "./TextPage.module.css";

export interface TextPageProps {
  readonly title: string;
  readonly lead: ReactNode;
  readonly children?: ReactNode;
}

/** Yalnızca yazıdan oluşan sayfaların ortak düzeni (lisanslar, durum, hata sayfaları). */
export function TextPage({ title, lead, children }: TextPageProps) {
  return (
    <main id="icerik" className={styles.page}>
      <h1>{title}</h1>
      <p className={styles.lead}>{lead}</p>
      {children}
    </main>
  );
}
