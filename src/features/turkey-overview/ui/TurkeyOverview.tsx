"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { formatCount } from "@/shared/lib/format";
import { Segmented } from "@/shared/ui/Segmented";
import {
  METRIC_LABELS,
  METRIC_SHORT_LABELS,
  nationalTotals,
  OVERVIEW_METRICS,
  stepLabel,
  type OverviewMetric,
  type ProvinceOverview,
} from "../domain/overview";
import { OverviewMap } from "./OverviewMap";
import { STEP_COLORS } from "./overviewLayers";
import { ProvinceCard } from "./ProvinceCard";
import styles from "./TurkeyOverview.module.css";

export interface TurkeyOverviewProps {
  readonly provinces: readonly ProvinceOverview[];
  readonly boundariesUrl: string;
  readonly calculatedAt: Date | null;
  /** Köy araması; sayfanın ilk işi budur. */
  readonly search: ReactNode;
}

/** Ana sayfanın girişi: soru ve köy araması, Türkiye haritası, altında genel sayılar. */
export function TurkeyOverview({
  provinces,
  boundariesUrl,
  calculatedAt,
  search,
}: TurkeyOverviewProps) {
  const router = useRouter();
  const [metric, setMetric] = useState<OverviewMetric>("risk");
  const [hovered, setHovered] = useState<string | null>(null);
  const [touched, setTouched] = useState<string | null>(null);
  const active = hovered ?? touched;
  const shown = provinces.find((province) => province.slug === active);

  // Dokunmatik ekranda küçük iller parmakla karışır: önce ilin özeti, haritası bağlantıyla açılır.
  const pick = (slug: string): void => {
    if (window.matchMedia?.("(hover: hover)").matches) {
      router.push(`/harita/${slug}`);
    } else {
      setTouched(slug);
    }
  };

  return (
    <>
      <section aria-labelledby="overview-title" className={styles.hero}>
        <div className={styles.intro}>
          <h1 id="overview-title" className={styles.title}>
            Köyünüz bir yangında kaç yoldan çıkabilir?
          </h1>
          <p className={styles.lead}>
            Türkiye&apos;deki köy ve mahallelerden orman yangınında yolla çıkmanın ne kadar zor
            olacağını gösterir.
          </p>
          {search}
        </div>

        <div className={styles.map}>
          <OverviewMap
            provinces={provinces}
            boundariesUrl={boundariesUrl}
            calculatedAt={calculatedAt}
            metric={metric}
            active={active}
            onHover={setHovered}
            onPick={pick}
          />
        </div>

        <div className={styles.controls}>
          <Segmented
            label="Haritada gösterilen ölçü"
            value={metric}
            options={OVERVIEW_METRICS.map((value) => [value, METRIC_SHORT_LABELS[value]] as const)}
            onChange={setMetric}
          />
          <Legend metric={metric} />
        </div>

        {shown ? <ProvinceCard province={shown} /> : null}
      </section>

      <Totals provinces={provinces} />
    </>
  );
}

function Legend({ metric }: { readonly metric: OverviewMetric }) {
  return (
    <figure className={styles.legend}>
      <figcaption>{METRIC_LABELS[metric]}</figcaption>
      <ol className={styles.ramp}>
        {STEP_COLORS.map((color, step) => (
          <li key={color}>
            <span style={{ background: color }} aria-hidden="true" />
            {stepLabel(step)}
          </li>
        ))}
      </ol>
      <p className={styles.note}>
        {metric === "risk"
          ? "Ormanla teması olmayan yerleşimler riskli sayılmaz."
          : "Tek çıkışlı yerde tek bir kavşak ya da yol kapanınca dışarıya başka yol kalmaz."}
      </p>
    </figure>
  );
}

function Totals({ provinces }: { readonly provinces: readonly ProvinceOverview[] }) {
  const totals = useMemo(() => nationalTotals(provinces), [provinces]);
  return (
    <dl className={styles.totals} aria-label="Türkiye geneli">
      <Total label="köy ve mahalle incelendi" value={totals.settlements} />
      <Total
        label={`tek çıkışlı; ${formatCount(totals.singleExitNearForest)} tanesi ormanla temaslı`}
        value={totals.singleExit}
      />
      <Total label="yerleşimde tahliye riski yüksek ya da çok yüksek" value={totals.highRisk} />
      <Total label="kişi bu riskli yerleşimlerde kayıtlı" value={totals.peopleAtHighRisk} />
    </dl>
  );
}

function Total({ label, value }: { readonly label: string; readonly value: number }) {
  return (
    <div className={styles.total}>
      <dt>{label}</dt>
      <dd className="num">{formatCount(value)}</dd>
    </div>
  );
}
