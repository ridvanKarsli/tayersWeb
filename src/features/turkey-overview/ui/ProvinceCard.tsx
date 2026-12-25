import Link from "next/link";
import { formatCount } from "@/shared/lib/format";
import { formatShare, highRiskCount, metricValue, type ProvinceOverview } from "../domain/overview";
import styles from "./TurkeyOverview.module.css";

/** Haritada seçilen ilin özeti. */
export function ProvinceCard({ province }: { readonly province: ProvinceOverview }) {
  return (
    <div className={styles.card}>
      <p className={styles.cardName}>{province.name}</p>
      <dl className={styles.cardFacts}>
        <div>
          <dt>Köy ve mahalle</dt>
          <dd>{formatCount(province.settlementCount)}</dd>
        </div>
        <div>
          <dt>Riski yüksek ya da çok yüksek</dt>
          <dd>
            {formatCount(highRiskCount(province.risk))}
            <span>{formatShare(metricValue(province, "risk"))}</span>
          </dd>
        </div>
        <div>
          <dt>Tek çıkışlı</dt>
          <dd>
            {formatCount(province.singleExit)}
            <span>{formatShare(metricValue(province, "single-exit"))}</span>
          </dd>
        </div>
      </dl>
      <Link href={`/harita/${province.slug}`} className={styles.cardLink}>
        {province.name} haritasını aç
      </Link>
    </div>
  );
}
