import type { SettlementIdentity } from "../domain/settlementDetail";
import styles from "./ReportSection.module.css";

const DEVELOPER_URL = "https://www.ridvankarsli.com";
const ASSEMBLY_AREAS_URL = "https://www.turkiye.gov.tr/afet-ve-acil-durum-yonetimi-baskanligi";

/** Yangından önce yapılabilecekler ve yanlışı düzeltmenin yolları. */
export function ReportSection({ settlement }: { readonly settlement: SettlementIdentity }) {
  const lat = settlement.lat.toFixed(5);
  const lon = settlement.lon.toFixed(5);
  const outside = { target: "_blank", rel: "noopener noreferrer" };
  return (
    <section aria-labelledby="report-title" className={styles.columns}>
      <h2 id="report-title">Bu bilgiyle ne yapabilirsiniz?</h2>
      <div>
        <h3>Yangından önce</h3>
        <ul>
          <li>
            Haritadaki yolları yerinde görün: hangisi geçit veriyor, hangisi dar, kapalı ya da
            toprak?
          </li>
          <li>
            Gördüğünüzü muhtarlık, belediye ve ilçe AFAD birimiyle konuşun; tek çıkışlı yerlerde
            ikinci bir yolu baştan belirleyin.
          </li>
          <li>
            Resmî toplanma alanınızı{" "}
            <a href={ASSEMBLY_AREAS_URL} {...outside}>
              e-Devlet&apos;teki toplanma alanı sorgulamasından
            </a>{" "}
            öğrenin.
          </li>
        </ul>
      </div>
      <div>
        <h3>Yanlış mı var?</h3>
        <ul>
          <li>
            Yol eksik ya da yanlış çizilmişse{" "}
            <a href={`https://www.openstreetmap.org/note/new#map=16/${lat}/${lon}`} {...outside}>
              açık yol haritasına not bırakın
            </a>
            . Harita düzelince bu sayfa da kendiliğinden yenilenir.
          </li>
          <li>
            Ad, nüfus ya da başka bir bilgi yanlışsa{" "}
            <a href={DEVELOPER_URL} {...outside}>
              siteyi geliştirene yazın
            </a>
            .
          </li>
          <li>
            Karşılaştırmak için{" "}
            <a href={`https://www.google.com/maps/@${lat},${lon},1500m/data=!3m1!1e3`} {...outside}>
              uydu görüntüsünü
            </a>{" "}
            ya da{" "}
            <a href={`https://www.openstreetmap.org/#map=15/${lat}/${lon}`} {...outside}>
              yol haritasını
            </a>{" "}
            açın.
          </li>
        </ul>
      </div>
    </section>
  );
}
