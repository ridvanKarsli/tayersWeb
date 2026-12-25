import Link from "next/link";
import { connection } from "next/server";
import { SiteSearch } from "@/app/_components/SiteSearch";
import { BOUNDARIES_URL } from "@/app/_data/mapUrls";
import { getDataDates, getOverview } from "@/app/_data/pageData";
import { ProvinceIndex, TurkeyOverview } from "@/features/turkey-overview";
import { IndependentExitsFigure } from "@/shared/ui/IndependentExitsFigure";
import styles from "./page.module.css";

export default async function HomePage() {
  await connection();
  const [provinces, dates] = await Promise.all([getOverview(), getDataDates()]);
  return (
    <main id="icerik">
      <TurkeyOverview
        provinces={provinces}
        boundariesUrl={BOUNDARIES_URL}
        calculatedAt={dates.resultsAt}
        search={<SiteSearch size="large" />}
      />
      <section aria-labelledby="bagimsiz-cikis" className={styles.explainer}>
        <div>
          <h2 id="bagimsiz-cikis">Yol çok, çıkış tek olabilir</h2>
          <p>
            Köyden üç yol çıkması üç çıkışı olduğu anlamına gelmez. Yollar aynı kavşakta
            birleşiyorsa orası kapandığında hepsi kapanır. TAYERS bu yüzden yolları değil,
            birbirinden bağımsız çıkışları sayar.
          </p>
          <Link href="/yontem">Hesabın tamamı</Link>
        </div>
        <IndependentExitsFigure />
      </section>
      <ProvinceIndex provinces={provinces} />
    </main>
  );
}
