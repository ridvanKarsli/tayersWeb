import Link from "next/link";
import { displayScore, RISK_COLORS } from "@/shared/assessment/assessment";
import type { RiskRules } from "@/shared/assessment/riskRules";
import { formatCount } from "@/shared/lib/format";
import type { RiskStanding, SettlementIdentity } from "../domain/settlementDetail";
import styles from "./StandingSection.module.css";

export interface StandingSectionProps {
  readonly settlement: SettlementIdentity;
  readonly standing: RiskStanding;
  readonly score: number;
  readonly rules: RiskRules;
}

/** İlin puan dağılımı içinde yerleşimin yeri. */
export function StandingSection({ settlement, standing, score, rules }: StandingSectionProps) {
  const { provinceRank, provinceTotal, districtRank, districtTotal, binPoints, distribution } =
    standing;
  const highest = Math.max(1, ...distribution);
  const own = Math.min(distribution.length - 1, Math.floor(score / binPoints));
  const limits = [0, ...rules.classes.map(({ max }) => max)];
  const scale = binPoints * distribution.length;
  return (
    <section aria-labelledby="standing-title">
      <h2 id="standing-title">{settlement.provinceName} içindeki yeri</h2>
      <p>
        Puan verilen {formatCount(provinceTotal)} köy ve mahalle arasında en riskliden başlayınca{" "}
        <strong>{formatCount(provinceRank)}.</strong> sırada; {settlement.districtName} ilçesinde{" "}
        {formatCount(districtTotal)} yerleşim arasında <strong>{formatCount(districtRank)}.</strong>{" "}
        <Link href={`/harita/${settlement.provinceSlug}?ilce=${settlement.districtSlug}`}>
          İlçenin listesini aç
        </Link>
      </p>
      <figure className={styles.figure}>
        <figcaption>
          Yerleşimlerin puana dağılımı; oklu sütun {settlement.name} ({displayScore(score)} puan),
          en uzun sütun {highest} yerleşim
        </figcaption>
        <ol className={styles.columns}>
          {distribution.map((count, index) => {
            const from = index * binPoints;
            const range = rules.classes.find(({ min, max }) => from >= min && from < max);
            return (
              <li
                key={from}
                className={index === own ? styles.own : undefined}
                title={`${from}–${from + binPoints} puan: ${count} yerleşim`}
              >
                <span
                  className={styles.column}
                  style={{
                    height: `${(count / highest) * 100}%`,
                    background: RISK_COLORS[range?.name ?? "none"],
                  }}
                />
                <span className="visually-hidden">
                  {from} ile {from + binPoints} puan arası: {count} yerleşim
                </span>
              </li>
            );
          })}
        </ol>
        <ol className={styles.axis} aria-hidden="true">
          {limits.map((limit) => (
            <li key={limit} style={{ left: `${(limit / scale) * 100}%` }}>
              {limit}
            </li>
          ))}
        </ol>
      </figure>
    </section>
  );
}
