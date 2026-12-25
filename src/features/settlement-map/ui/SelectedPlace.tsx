import Link from "next/link";
import {
  describeExits,
  describeRisk,
  settlementPath,
  type SettlementPoint,
} from "@/shared/assessment/settlement";
import styles from "./SelectedPlace.module.css";

/** Seçili yerin özeti: haritayı göremeyen de seçimin sonucunu okur ve ayrıntıya geçer. */
export function SelectedPlace({
  point,
  provinceSlug,
}: {
  readonly point: SettlementPoint | null;
  readonly provinceSlug: string;
}) {
  return (
    <div role="status" className={styles.place}>
      {point ? (
        <>
          <span>
            <strong>{point.name}</strong>, {point.districtName}: {describeRisk(point)};{" "}
            {describeExits(point.nodeDisjointExits).toLocaleLowerCase("tr-TR")}.
          </span>
          <Link href={settlementPath(provinceSlug, point)}>Ayrıntıları gör</Link>
        </>
      ) : null}
    </div>
  );
}
