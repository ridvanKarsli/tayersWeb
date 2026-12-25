import Link from "next/link";
import { RISK_COLORS } from "@/shared/assessment/assessment";
import type { RiskRules } from "@/shared/assessment/riskRules";
import { formatDate, formatDistance, formatPercent } from "@/shared/lib/format";
import { NO_TILES, type MapTiles } from "@/shared/map/layers";
import { PageActions } from "@/shared/ui/PageActions";
import { calculatedAt, doubtsAbout, type SettlementDetail } from "../domain/settlementDetail";
import type { DetailMapUrls } from "./DetailMap";
import { DOUBT_TEXTS, identityLine, summaryLines, verdict } from "./detailText";
import { ExitExplorer } from "./ExitExplorer";
import { FireSection } from "./FireSection";
import { NearbySection } from "./NearbySection";
import { ReportSection } from "./ReportSection";
import { ScoreCard } from "./ScoreCard";
import { ScoreSection } from "./ScoreSection";
import styles from "./SettlementDetailView.module.css";
import { StandingSection } from "./StandingSection";

export interface SettlementDetailViewProps {
  readonly detail: SettlementDetail;
  readonly rules: RiskRules;
  readonly urls: DetailMapUrls;
  readonly tiles?: MapTiles;
}

/** Yerleşim sayfası: önce düz Türkçe sonuç, sonra harita, sonra ayrıntılar. */
export function SettlementDetailView({
  detail,
  rules,
  urls,
  tiles = NO_TILES,
}: SettlementDetailViewProps) {
  const { settlement, fire, standing, nearby } = detail;
  const province = `/harita/${settlement.provinceSlug}`;
  const score = fire?.riskScore ?? null;
  const doubts = doubtsAbout(detail);
  const day = calculatedAt(detail);

  return (
    <article className={styles.page}>
      <header className={styles.hero}>
        <div>
          <nav aria-label="Konum" className={styles.breadcrumb}>
            <Link href={province}>{settlement.provinceName}</Link>
            <span aria-hidden="true">/</span>
            <Link href={`${province}?ilce=${settlement.districtSlug}`}>
              {settlement.districtName}
            </Link>
          </nav>
          <h1>{settlement.name}</h1>
          <p className={styles.identity}>{identityLine(detail)}</p>
          <p className={styles.verdict}>
            <span
              aria-hidden="true"
              style={{ background: RISK_COLORS[fire?.riskClass ?? "none"] }}
            />
            {verdict(detail)}
          </p>
          <ul className={styles.summary}>
            {summaryLines(detail, rules).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        {score === null ? null : (
          <ScoreCard score={score} riskClass={fire?.riskClass ?? null} rules={rules} />
        )}
      </header>

      {doubts.length > 0 ? (
        <aside className={styles.doubts} aria-label="Bu sonucu okurken">
          <strong>Bu sonucu okurken</strong>
          <ul>
            {doubts.map((doubt) => (
              <li key={doubt}>{DOUBT_TEXTS[doubt]}</li>
            ))}
          </ul>
        </aside>
      ) : null}

      <p className={styles.standing}>
        Bu bir ön taramadır, gerçek durum farklı olabilir. Afet anında AFAD ve 112&apos;nin
        talimatları geçerlidir.
      </p>
      <PageActions title={`${settlement.name}, ${settlement.districtName}`} />

      <section aria-labelledby="exits-title">
        <h2 id="exits-title">Çıkış yolları</h2>
        <p>
          Açık alan, en az {formatDistance(rules.openArea.minDistanceM)} uzakta ve çevresinde orman
          payı en çok {formatPercent(rules.openArea.relaxedMaxForestRatio)} olan bir ana yol
          noktasıdır; resmî toplanma alanı değildir. Hesap orada biter, oradan ileriye yol olup
          olmadığını söylemez. <Link href="/yontem#acik-alan">Açık alan nedir?</Link>
        </p>
        <ExitExplorer detail={detail} rules={rules} urls={urls} tiles={tiles} />
      </section>

      {score !== null && fire?.riskBreakdown ? (
        <ScoreSection score={score} breakdown={fire.riskBreakdown} rules={rules} />
      ) : null}
      {score !== null && standing ? (
        <StandingSection settlement={settlement} standing={standing} score={score} rules={rules} />
      ) : null}
      {fire ? <FireSection detail={detail} fire={fire} rules={rules} /> : null}
      {nearby.length > 0 ? <NearbySection nearby={nearby} /> : null}
      <ReportSection settlement={settlement} />

      {day ? <p className={styles.calculatedAt}>Son hesap: {formatDate(day)}</p> : null}
    </article>
  );
}
