import Link from "next/link";
import { displayScore } from "@/shared/assessment/assessment";
import { riskPartRules, type RiskRules } from "@/shared/assessment/riskRules";
import { wholePoints, type RiskBreakdown } from "../domain/settlementDetail";
import styles from "./ScoreSection.module.css";

export interface ScoreSectionProps {
  readonly score: number;
  readonly breakdown: RiskBreakdown;
  readonly rules: RiskRules;
}

/** Puanın bölümleri; her çubuk bölümün en çok verebileceği puana göre dolar. */
export function ScoreSection({ score, breakdown, rules }: ScoreSectionProps) {
  const total = displayScore(score);
  const points = wholePoints(breakdown, total);
  const parts = riskPartRules(rules);
  const longest = Math.max(...parts.map(({ max }) => max));
  const unknown = parts.filter(({ part }) => breakdown[part] === null);
  return (
    <section className={styles.section} aria-labelledby="score-title">
      <h2 id="score-title">Puan nereden geliyor?</h2>
      <p>
        Puan yangın çıkma olasılığını değil, yangın anında buradan yolla çıkmanın ne kadar zor
        olacağını anlatır. Beş bölümün toplamıdır; en ağırı bağımsız çıkış sayısıdır.{" "}
        <Link href="/yontem#puan">Nasıl hesaplanıyor?</Link>
      </p>
      {unknown.length > 0 ? (
        <p className={styles.incomplete}>
          {unknown.map(({ label }) => `“${label}”`).join(" ve ")} bölümü bilinmediği için 0 sayıldı;
          gerçek puan en çok {unknown.reduce((sum, { max }) => sum + max, 0)} puan daha yüksek
          olabilir.
        </p>
      ) : null}
      <table className={styles.table}>
        <caption className="visually-hidden">Puanın bölümleri</caption>
        <thead>
          <tr>
            <th scope="col">Bölüm</th>
            <th scope="col">Puan</th>
          </tr>
        </thead>
        <tbody>
          {parts.map(({ part, label, hint, max }) => (
            <tr key={part}>
              <th scope="row">
                {label}
                <span className={styles.hint}>{hint}</span>
              </th>
              <td>
                <span className={styles.points}>
                  {breakdown[part] === null ? "bilinmiyor" : points[part]}
                  <span> / {max}</span>
                </span>
                <span
                  className={styles.meter}
                  aria-hidden="true"
                  style={{ width: `${(max / longest) * 100}%` }}
                >
                  <span style={{ width: `${((breakdown[part] ?? 0) / max) * 100}%` }} />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Toplam</th>
            <td>
              <span className={styles.points}>
                {total}
                <span> / {parts.reduce((sum, { max }) => sum + max, 0)}</span>
              </span>
            </td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}
