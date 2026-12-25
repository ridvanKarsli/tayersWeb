import Link from "next/link";
import { displayScore, RISK_COLORS, RISK_TEXT_COLORS } from "@/shared/assessment/assessment";
import { describeExits, describeRisk, settlementPath } from "@/shared/assessment/settlement";
import { formatDistance } from "@/shared/lib/format";
import type { NearbySettlement } from "../domain/settlementDetail";
import styles from "./NearbySection.module.css";

/** Çevredeki yerleşimler: komşu köyle karşılaştırmanın kısa yolu. */
export function NearbySection({ nearby }: { readonly nearby: readonly NearbySettlement[] }) {
  return (
    <section aria-labelledby="nearby-title">
      <h2 id="nearby-title">Yakındaki yerleşimler</h2>
      <ul className={styles.list}>
        {nearby.map(({ settlement, provinceSlug, distanceM }) => (
          <li key={settlement.id}>
            <Link href={settlementPath(provinceSlug, settlement)} prefetch={false}>
              <span className={styles.name}>{settlement.name}</span>
              <span className={styles.facts}>
                {formatDistance(distanceM)}, {describeExits(settlement.nodeDisjointExits)}
              </span>
              <span
                className={styles.score}
                style={
                  settlement.riskClass
                    ? {
                        background: RISK_COLORS[settlement.riskClass],
                        color: RISK_TEXT_COLORS[settlement.riskClass],
                      }
                    : undefined
                }
              >
                <span aria-hidden="true">
                  {settlement.riskScore === null ? "–" : displayScore(settlement.riskScore)}
                </span>
                <span className="visually-hidden">{describeRisk(settlement)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
