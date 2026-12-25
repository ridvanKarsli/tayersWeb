"use client";

import { useState } from "react";
import type { MapTiles } from "@/shared/map/layers";
import type { RiskRules } from "@/shared/assessment/riskRules";
import { formatDistance } from "@/shared/lib/format";
import {
  criticalLengthM,
  criticalPoints,
  hasCriticalPoints,
  type SettlementDetail,
} from "../domain/settlementDetail";
import { directionName } from "./detailText";
import { DetailMap, type DetailMapUrls } from "./DetailMap";
import styles from "./ExitExplorer.module.css";
import { ExitTable } from "./ExitTable";
import { MapLegend } from "./MapLegend";

/** En yakın kaç kritik kavşak yazıyla da verilir. */
const MAX_LISTED = 5;

export interface ExitExplorerProps {
  readonly detail: SettlementDetail;
  readonly rules: RiskRules;
  readonly urls: DetailMapUrls;
  readonly tiles: MapTiles;
}

/** Harita ve çıkış tablosu birlikte: tabloda üzerine gelinen yol haritada öne çıkar. */
export function ExitExplorer({ detail, rules, urls, tiles }: ExitExplorerProps) {
  const [activeExit, setActiveExit] = useState<number | null>(null);
  const exits = detail.access?.exits ?? [];
  const critical = criticalPoints(detail);
  const criticalLength = criticalLengthM(detail.access);
  return (
    <>
      <div className={styles.map}>
        <DetailMap detail={detail} urls={urls} tiles={tiles} activeExit={activeExit} />
      </div>
      <p className={styles.warning}>Bu çizgiler tahliye güzergâhı değildir.</p>
      <MapLegend detail={detail} tiles={tiles} />
      {exits.length > 0 ? (
        <ExitTable
          exits={exits}
          corridorM={rules.exitCorridorM}
          active={activeExit}
          onActivate={setActiveExit}
        />
      ) : null}
      {hasCriticalPoints(detail.access) ? (
        <p>
          Kapanırsa yerleşimi kesen{" "}
          {[
            ...(critical.length > 0 ? [`${critical.length} kavşak`] : []),
            ...(criticalLength > 0 ? [`toplam ${formatDistance(criticalLength)} yol`] : []),
          ].join(" ve ")}{" "}
          var.
          {critical.length > 0
            ? ` ${critical.length === 1 ? "Kavşak" : "Kavşaklar"} yerleşimin ortasından kuş uçuşu ${critical
                .slice(0, MAX_LISTED)
                .map(
                  ({ distanceM, bearingDeg }) =>
                    `${formatDistance(distanceM)} ${directionName(bearingDeg)}`,
                )
                .join(", ")}${critical.length > MAX_LISTED ? " ve daha uzakta" : ""}.`
            : null}
        </p>
      ) : null}
    </>
  );
}
