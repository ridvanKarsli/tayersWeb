"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { RISK_COLORS } from "@/shared/assessment/assessment";
import { formatCount } from "@/shared/lib/format";
import { byName } from "@/shared/lib/turkish";
import { Segmented } from "@/shared/ui/Segmented";
import {
  formatShare,
  metricValue,
  noForestContactCount,
  rankProvinces,
  type OverviewMetric,
  type ProvinceOverview,
} from "../domain/overview";
import styles from "./ProvinceIndex.module.css";

type Order = "name" | OverviewMetric;

const ORDERS: readonly (readonly [Order, string])[] = [
  ["risk", "Riske göre"],
  ["single-exit", "Tek çıkışa göre"],
  ["name", "Ada göre"],
];

/** Çubuğun parçaları, soldan sağa: en ağır sınıf solda, iller göz hizasında karşılaştırılır. */
const PARTS: readonly (readonly [
  label: string,
  color: string,
  count: (province: ProvinceOverview) => number,
])[] = [
  ["Çok yüksek", RISK_COLORS["Çok yüksek"], (p) => p.risk.veryHigh],
  ["Yüksek", RISK_COLORS.Yüksek, (p) => p.risk.high],
  ["Orta", RISK_COLORS.Orta, (p) => p.risk.medium],
  ["Düşük", RISK_COLORS.Düşük, (p) => p.risk.low],
  ["Ormanla teması yok", "var(--no-contact)", noForestContactCount],
  ["Hesaplanamadı", RISK_COLORS.none, (p) => p.notEvaluated],
];

/** Bütün iller: risk dağılımı ve seçilen sıraya göre pay. */
export function ProvinceIndex({ provinces }: { readonly provinces: readonly ProvinceOverview[] }) {
  const [order, setOrder] = useState<Order>("risk");
  const sorted = useMemo(
    () => (order === "name" ? [...provinces].sort(byName) : rankProvinces(provinces, order)),
    [provinces, order],
  );
  const metric: OverviewMetric = order === "single-exit" ? "single-exit" : "risk";

  return (
    <section id="iller" aria-labelledby="iller-title" className={styles.section}>
      <div className={styles.head}>
        <h2 id="iller-title" className={styles.heading}>
          İller
        </h2>
        <Segmented label="Sıralama" value={order} options={ORDERS} onChange={setOrder} />
      </div>
      <p className={styles.caption}>
        {metric === "risk"
          ? "Sayı, tahliye riski yüksek ya da çok yüksek olan köy ve mahallelerin payıdır."
          : "Sayı, dışarıya tek bağımsız çıkışı olan köy ve mahallelerin payıdır."}
      </p>
      <BarKey />
      <ol className={styles.columns}>
        {sorted.map((province, index) => (
          <li key={province.slug}>
            <Link href={`/harita/${province.slug}`} className={styles.row}>
              {order === "name" ? null : <span className={styles.rank}>{index + 1}</span>}
              <span className={styles.name}>{province.name}</span>
              <span className={styles.share}>{formatShare(metricValue(province, metric))}</span>
              <span className="visually-hidden">{describe(province)}</span>
              <span className={styles.bar} aria-hidden="true">
                {PARTS.map(([label, color, count]) => {
                  const value = count(province);
                  return value > 0 ? (
                    <span key={label} style={{ flexGrow: value, background: color }} />
                  ) : null;
                })}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function describe(province: ProvinceOverview): string {
  const share = (metric: OverviewMetric): string => formatShare(metricValue(province, metric));
  return `, ${formatCount(province.settlementCount)} köy ve mahalle, riski yüksek ya da çok yüksek ${share("risk")}, tek çıkışlı ${share("single-exit")}`;
}

function BarKey() {
  return (
    <ul className={styles.key} aria-label="Çubukların renkleri">
      {PARTS.map(([label, color]) => (
        <li key={label}>
          <span style={{ background: color }} aria-hidden="true" />
          {label}
        </li>
      ))}
    </ul>
  );
}
