"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { displayScore, RISK_COLORS, RISK_TEXT_COLORS } from "@/shared/assessment/assessment";
import { describeRisk, settlementPath, type SettlementPoint } from "@/shared/assessment/settlement";
import { formatCount } from "@/shared/lib/format";
import { Segmented } from "@/shared/ui/Segmented";
import { LIST_ORDERS, sortSettlements, type ListOrder } from "../domain/provinceMap";
import { listLine, ORDER_LABELS } from "./mapText";
import styles from "./SettlementList.module.css";

const PAGE_SIZE = 50;

export interface SettlementListProps {
  readonly provinceSlug: string;
  /** Süzgeçten geçen yerleşimler. */
  readonly points: readonly SettlementPoint[];
  readonly order: ListOrder;
  readonly onOrder: (order: ListOrder) => void;
  readonly selectedId: number | null;
  readonly onHighlight: (id: number | null) => void;
  readonly onShow: (id: number) => void;
}

/** Süzgece uyan yerleşimler, en önceliklisi başta. */
export function SettlementList({
  provinceSlug,
  points,
  order,
  onOrder,
  selectedId,
  onHighlight,
  onShow,
}: SettlementListProps) {
  const [pages, setPages] = useState(1);
  const sorted = useMemo(() => sortSettlements(points, order), [points, order]);
  const [printing, setPrinting] = useState(false);
  const shown = printing ? sorted : sorted.slice(0, pages * PAGE_SIZE);
  const list = useRef<HTMLOListElement>(null);
  const rest = sorted.length - shown.length;

  useEffect(() => {
    // Kâğıda listenin tamamı basılır: ilk sayfası basılsaydı eksik olduğu anlaşılmazdı.
    const before = (): void => flushSync(() => setPrinting(true));
    const after = (): void => setPrinting(false);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);

  function showMore(): void {
    flushSync(() => setPages(pages + 1));
    // Düğme kaybolabilir; odak yeni gelen ilk yerleşime geçer.
    list.current?.children[shown.length]?.querySelector("a")?.focus();
  }

  if (points.length === 0) {
    return <p>Süzgece uyan yerleşim yok. Süzgeç sekmesinden seçimleri genişletin.</p>;
  }
  return (
    <>
      <Segmented
        label="Sıralama"
        value={order}
        options={LIST_ORDERS.map((value) => [value, ORDER_LABELS[value]] as const)}
        onChange={onOrder}
      />
      <ol ref={list} className={styles.list} onMouseLeave={() => onHighlight(null)}>
        {shown.map((point, index) => (
          <li
            key={point.id}
            className={point.id === selectedId ? styles.selected : undefined}
            onMouseEnter={() => onHighlight(point.id)}
          >
            <span className={styles.rank}>{index + 1}</span>
            <Link
              href={settlementPath(provinceSlug, point)}
              prefetch={false}
              className={styles.link}
            >
              <span className={styles.name}>{point.name}</span>
              <span className={styles.line}>{listLine(point)}</span>
            </Link>
            <Score point={point} />
            <button
              type="button"
              className={styles.pin}
              aria-label={`${point.name}: haritada göster`}
              title="Haritada göster"
              onClick={() => onShow(point.id)}
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
                <path
                  d="M8 14.2S3.4 9.6 3.4 6.4a4.6 4.6 0 0 1 9.2 0c0 3.2-4.6 7.8-4.6 7.8Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle cx="8" cy="6.4" r="1.6" fill="currentColor" />
              </svg>
            </button>
          </li>
        ))}
      </ol>
      {rest > 0 ? (
        <button type="button" className={styles.more} onClick={showMore}>
          {formatCount(Math.min(PAGE_SIZE, rest))} yerleşim daha göster
          <span>{formatCount(rest)} kaldı</span>
        </button>
      ) : null}
    </>
  );
}

function Score({ point }: { readonly point: SettlementPoint }) {
  if (point.riskClass === null || point.riskScore === null) {
    return (
      <span className={styles.noScore} title={describeRisk(point)}>
        <span aria-hidden="true">–</span>
        <span className="visually-hidden">{describeRisk(point)}</span>
      </span>
    );
  }
  return (
    <span
      className={styles.score}
      style={{
        background: RISK_COLORS[point.riskClass],
        color: RISK_TEXT_COLORS[point.riskClass],
      }}
    >
      <span className="visually-hidden">{point.riskClass} risk, puan </span>
      {displayScore(point.riskScore)}
    </span>
  );
}
