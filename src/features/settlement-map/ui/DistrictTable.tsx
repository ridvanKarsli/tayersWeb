"use client";

import { useMemo } from "react";
import { RISK_COLORS, RISK_GROUP_LABELS, type RiskGroup } from "@/shared/assessment/assessment";
import type { SettlementPoint } from "@/shared/assessment/settlement";
import { formatCount } from "@/shared/lib/format";
import { summarizeDistricts, type District } from "../domain/provinceMap";
import styles from "./DistrictTable.module.css";

/** En ağır sınıf solda: ilçeler göz hizasında karşılaştırılır. */
const PARTS: readonly RiskGroup[] = ["Çok yüksek", "Yüksek", "Orta", "Düşük", "none"];

export interface DistrictTableProps {
  readonly districts: readonly District[];
  readonly settlements: readonly SettlementPoint[];
  readonly selectedSlug: string | null;
  readonly onSelect: (slug: string | null) => void;
}

/** İlçelerin risk dağılımı; ilçeye basınca harita ve liste o ilçeye süzülür. */
export function DistrictTable({
  districts,
  settlements,
  selectedSlug,
  onSelect,
}: DistrictTableProps) {
  const rows = useMemo(
    () =>
      summarizeDistricts(
        districts,
        settlements.filter((point) => point.kind !== "HAMLET"),
      ),
    [districts, settlements],
  );
  return (
    <table className={styles.table}>
      <caption>Köy ve mahalle sayıları. İlçeye basınca harita ve liste ona göre süzülür.</caption>
      <thead>
        <tr>
          <th scope="col">İlçe</th>
          <th scope="col">Riski yüksek</th>
          <th scope="col">Tek çıkışlı</th>
          <th scope="col">Toplam</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.slug} className={row.slug === selectedSlug ? styles.selected : undefined}>
            <th scope="row">
              <button
                type="button"
                aria-pressed={row.slug === selectedSlug}
                onClick={() => onSelect(row.slug === selectedSlug ? null : row.slug)}
              >
                {row.name}
              </button>
              <span className={styles.bar} aria-hidden="true">
                {PARTS.map((group) => (
                  <span
                    key={group}
                    title={RISK_GROUP_LABELS[group]}
                    style={{ flexGrow: row.risk.get(group) ?? 0, background: RISK_COLORS[group] }}
                  />
                ))}
              </span>
            </th>
            <td>{formatCount(row.highRisk)}</td>
            <td>{formatCount(row.singleExit)}</td>
            <td>{formatCount(row.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
