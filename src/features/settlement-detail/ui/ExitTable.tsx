import { formatDistance, formatPercent } from "@/shared/lib/format";
import { exitColor } from "@/shared/map/exits";
import { hasRoughRoad, sharesRoad, type ExitRoute } from "../domain/settlementDetail";
import { directionName, exitNumbers, lengthText, routeText } from "./detailText";
import styles from "./ExitTable.module.css";

export interface ExitTableProps {
  readonly exits: readonly ExitRoute[];
  /** Orman payının ölçüldüğü ilk kesim (metre). */
  readonly corridorM: number;
  readonly active: number | null;
  readonly onActivate: (number: number | null) => void;
}

/** Çıkış yolları: hangi yöne, nereye, ne kadar; dar ekranda her yol bir kart olur. */
export function ExitTable({ exits, corridorM, active, onActivate }: ExitTableProps) {
  const anyShared = exits.some(sharesRoad);
  const headings = {
    direction: "Yön ve varış",
    length: "Açık alana uzaklık",
    forest: `İlk ${formatDistance(corridorM)}: orman`,
    rough: "Kayıtlı stabilize yol",
    shared: "Ortak kesim",
  };
  return (
    <table className={styles.table} onMouseLeave={() => onActivate(null)}>
      <caption className="visually-hidden">Çıkış yolları</caption>
      <thead>
        <tr>
          <th scope="col">Yol</th>
          <th scope="col">{headings.direction}</th>
          <th scope="col">{headings.length}</th>
          <th scope="col">{headings.forest}</th>
          <th scope="col">{headings.rough}</th>
          {anyShared ? <th scope="col">{headings.shared}</th> : null}
        </tr>
      </thead>
      <tbody>
        {exits.map((exit) => (
          <tr
            key={exit.number}
            className={exit.number === active ? styles.active : undefined}
            onMouseEnter={() => onActivate(exit.number)}
          >
            <th scope="row">
              <button
                type="button"
                aria-pressed={exit.number === active}
                onClick={() => onActivate(exit.number === active ? null : exit.number)}
              >
                <span
                  aria-hidden="true"
                  className={styles.line}
                  style={{ background: exitColor(exit.number) }}
                />
                {exit.number}. çıkış
              </button>
            </th>
            <td data-label={headings.direction}>
              <Route exit={exit} />
            </td>
            <td data-label={headings.length}>{lengthText(exit)}</td>
            <td data-label={headings.forest}>{formatPercent(exit.forestRatio)}</td>
            <td
              data-label={headings.rough}
              className={hasRoughRoad(exit) ? styles.rough : undefined}
            >
              {exit.trackRatio === 0 ? "kayıt yok" : formatPercent(exit.trackRatio)}
            </td>
            {anyShared ? (
              <td data-label={headings.shared}>
                {sharesRoad(exit)
                  ? `${formatDistance(exit.sharedLengthM)}, ${exitNumbers(exit.sharedWith)} ile`
                  : "yok"}
              </td>
            ) : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Route({ exit }: { readonly exit: ExitRoute }) {
  const direction = exit.bearingDeg === null ? null : directionName(exit.bearingDeg);
  const route = routeText(exit);
  return (
    <span className={styles.route}>
      {direction ? <strong>{direction}</strong> : null}
      {route}
      {direction === null && route === null ? "—" : null}
    </span>
  );
}
