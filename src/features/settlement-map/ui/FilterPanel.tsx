"use client";

import { useMemo, useRef } from "react";
import {
  EXIT_BUCKET_LABELS,
  EXIT_BUCKETS,
  RISK_COLORS,
  RISK_GROUP_LABELS,
  RISK_GROUPS,
} from "@/shared/assessment/assessment";
import type { SettlementPoint } from "@/shared/assessment/settlement";
import { formatCount } from "@/shared/lib/format";
import { filterCounts, isFiltered, NO_FILTER, toggled, type MapFilter } from "../domain/mapFilter";
import type { District } from "../domain/provinceMap";
import styles from "./FilterPanel.module.css";

export interface FilterPanelProps {
  readonly districts: readonly District[];
  readonly settlements: readonly SettlementPoint[];
  readonly filter: MapFilter;
  readonly onChange: (filter: MapFilter) => void;
}

/** İlçe, risk sınıfı ve çıkış sayısı süzgeçleri; çubuklar ilin dağılımını gösterir. */
export function FilterPanel({ districts, settlements, filter, onChange }: FilterPanelProps) {
  const first = useRef<HTMLSelectElement>(null);
  const counts = useMemo(() => filterCounts(settlements, filter), [settlements, filter]);
  const hamlets = useMemo(
    () => settlements.filter((point) => point.kind === "HAMLET").length,
    [settlements],
  );
  const riskMax = Math.max(1, ...counts.risk.values());
  const exitMax = Math.max(1, ...counts.exits.values());

  return (
    <div className={styles.filters}>
      <label className={styles.select}>
        <span>İlçe</span>
        <select
          ref={first}
          value={filter.districtSlug ?? ""}
          onChange={(event) => onChange({ ...filter, districtSlug: event.target.value || null })}
        >
          <option value="">Bütün ilçeler</option>
          {districts.map((district) => (
            <option key={district.slug} value={district.slug}>
              {district.name}
            </option>
          ))}
        </select>
      </label>

      <fieldset className={styles.group}>
        <legend>Tahliye riski</legend>
        {RISK_GROUPS.map((group) => (
          <CountToggle
            key={group}
            label={RISK_GROUP_LABELS[group]}
            count={counts.risk.get(group) ?? 0}
            max={riskMax}
            color={RISK_COLORS[group]}
            checked={filter.riskGroups.has(group)}
            onToggle={() => onChange({ ...filter, riskGroups: toggled(filter.riskGroups, group) })}
          />
        ))}
      </fieldset>

      <fieldset className={styles.group}>
        <legend>Bağımsız çıkış sayısı</legend>
        {EXIT_BUCKETS.map((bucket) => (
          <CountToggle
            key={bucket}
            label={EXIT_BUCKET_LABELS[bucket]}
            count={counts.exits.get(bucket) ?? 0}
            max={exitMax}
            checked={filter.exitBuckets.has(bucket)}
            onToggle={() =>
              onChange({ ...filter, exitBuckets: toggled(filter.exitBuckets, bucket) })
            }
          />
        ))}
      </fieldset>

      {hamlets > 0 ? (
        <label className={styles.switch}>
          <input
            type="checkbox"
            checked={filter.hamlets}
            onChange={() => onChange({ ...filter, hamlets: !filter.hamlets })}
          />
          <span>
            Mezra ve yaylaları da göster
            <small>Nüfus kaydı olmayan {formatCount(hamlets)} yer</small>
          </span>
        </label>
      ) : null}

      {isFiltered(filter) ? (
        <button
          type="button"
          className={styles.reset}
          onClick={() => {
            onChange({ ...NO_FILTER, hamlets: filter.hamlets });
            first.current?.focus();
          }}
        >
          Süzgeçleri temizle
        </button>
      ) : null}
    </div>
  );
}

interface CountToggleProps {
  readonly label: string;
  readonly count: number;
  readonly max: number;
  readonly color?: string;
  readonly checked: boolean;
  readonly onToggle: () => void;
}

function CountToggle({ label, count, max, color, checked, onToggle }: CountToggleProps) {
  return (
    <label className={styles.toggle}>
      <input type="checkbox" checked={checked} onChange={onToggle} />
      <span className={styles.toggleLabel}>{label}</span>
      <span className={styles.toggleBar} aria-hidden="true">
        <span
          style={{ width: `${(count / max) * 100}%`, ...(color ? { background: color } : {}) }}
        />
      </span>
      <span className={styles.count}>{formatCount(count)}</span>
    </label>
  );
}
