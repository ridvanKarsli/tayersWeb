import { displayScore, RISK_COLORS, type RiskClass } from "@/shared/assessment/assessment";
import type { RiskRules } from "@/shared/assessment/riskRules";
import styles from "./ScoreCard.module.css";

export interface ScoreCardProps {
  readonly score: number;
  readonly riskClass: RiskClass | null;
  readonly rules: RiskRules;
}

/** Puan ve sınıf ölçeği: puanın dört sınıf arasındaki yeri, sınıfların sınırlarıyla. */
export function ScoreCard({ score, riskClass, rules }: ScoreCardProps) {
  const highest = rules.classes.at(-1)?.max ?? 100;
  return (
    <section className={styles.card} aria-labelledby="score-card-title">
      <h2 id="score-card-title">Tahliye riski puanı</h2>
      <p className={styles.value}>
        <span className="num">{displayScore(score)}</span>
        <span className={styles.max}>/{highest}</span>
        {riskClass ? <strong>{riskClass}</strong> : null}
      </p>
      <div className={styles.scale} aria-hidden="true">
        {rules.classes.map(({ name, min, max }) => (
          <span
            key={name}
            className={name === riskClass ? styles.current : undefined}
            style={{ flexGrow: max - min, background: RISK_COLORS[name] }}
          />
        ))}
        <i style={{ left: `${(Math.min(score, highest) / highest) * 100}%` }} />
      </div>
      <ol className={styles.limits} aria-hidden="true">
        {[0, ...rules.classes.map(({ max }) => max)].map((limit) => (
          <li key={limit} style={{ left: `${(limit / highest) * 100}%` }}>
            {limit}
          </li>
        ))}
      </ol>
      <ul className={styles.names} aria-label="Risk sınıflarının puan aralıkları">
        {rules.classes.map(({ name, min, max }) => (
          <li key={name} aria-current={name === riskClass ? "true" : undefined}>
            <span aria-hidden="true" style={{ background: RISK_COLORS[name] }} />
            {name}
            <span className="visually-hidden">
              , {min} ile {max} arası
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
