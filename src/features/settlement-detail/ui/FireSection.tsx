import type { CSSProperties } from "react";
import type { RiskRules } from "@/shared/assessment/riskRules";
import { formatCount, formatDate, formatDistance, formatPercent } from "@/shared/lib/format";
import { firesByYear, type FireResult, type SettlementDetail } from "../domain/settlementDetail";
import { FIRE_COLOR } from "./detailLayers";
import styles from "./FireSection.module.css";

export interface FireSectionProps {
  readonly detail: SettlementDetail;
  readonly fire: FireResult;
  readonly rules: RiskRules;
}

/** Çevredeki orman ve yıllara göre uydunun gördüğü yangın noktaları. */
export function FireSection({ detail, fire, rules }: FireSectionProps) {
  const years = firesByYear(detail);
  const points = years.reduce((sum, year) => sum + year.points, 0);
  const days = years.reduce((sum, year) => sum + year.days, 0);
  const radius = formatDistance(rules.historyRadiusM);
  return (
    <section aria-labelledby="fire-title">
      <h2 id="fire-title">Orman ve geçmiş yangınlar</h2>
      <p>
        {formatDistance(rules.forestContact.radiusM)} çevresinin{" "}
        {formatPercent(fire.forestRatio1km)} kadarı yangına yatkın orman ve makidir.{" "}
        {points === 0
          ? `${formatDate(fire.historyStart)} gününden ${formatDate(fire.historyCutoff)} gününe kadar uydu, ${radius} çevrede yangın görmedi.`
          : `${formatDate(fire.historyStart)} ile ${formatDate(fire.historyCutoff)} arasında uydu, ${radius} çevrede ${formatCount(days)} ayrı günde ${formatCount(points)} sıcak nokta gördü.`}
      </p>
      {points > 0 ? (
        <>
          <YearColumns years={years} />
          <p className={styles.note}>
            Nokta sayısı yangın sayısı değildir: büyük bir yangın çok sayıda nokta olarak görünür.
            Tarla ya da çöp ateşi de nokta olarak görünebilir.
          </p>
        </>
      ) : null}
    </section>
  );
}

function YearColumns({ years }: { readonly years: ReturnType<typeof firesByYear> }) {
  const highest = Math.max(...years.map((year) => year.points));
  const partial = years.filter((year) => year.partial).map(({ year }) => year);
  return (
    <figure className={styles.figure}>
      <figcaption>
        Yıllara göre uydunun gördüğü nokta
        {partial.length > 0 ? `; taralı ${partial.join(" ve ")} eksik yıldır` : null}
      </figcaption>
      <ol className={styles.columns}>
        {years.map(({ year, points, days, partial: half }) => (
          <li key={year} title={`${year}: ${points} nokta, ${days} gün`}>
            <span className={points === 0 ? styles.zero : styles.value}>{points}</span>
            <span
              aria-hidden="true"
              className={half ? styles.halfYear : styles.column}
              style={{ "--share": points / highest, "--fire": FIRE_COLOR } as CSSProperties}
            />
            <span className={styles.year}>{year}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
