import type { Metadata } from "next";
import { connection } from "next/server";
import { TextPage } from "@/shared/ui/TextPage";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Veri lisansları",
  description: "TAYERS'in hesaplarında kullanılan açık verilerin kaynakları ve lisansları.",
};

/** Lisansların zorunlu kıldığı atıflar; arayüzün başka yerinde veri kaynağı adı geçmez. */
const CREDITS: readonly (readonly [credit: string, license: string, href: string])[] = [
  [
    "© OpenStreetMap katkıda bulunanlar",
    "Open Database License (ODbL)",
    "https://www.openstreetmap.org/copyright",
  ],
  ["Türkiye İstatistik Kurumu (TÜİK)", "Kaynak gösterilerek", "https://www.tuik.gov.tr"],
  [
    "ESA WorldCover © ESA WorldCover project / Contains modified Copernicus Sentinel data",
    "CC BY 4.0",
    "https://esa-worldcover.org",
  ],
  [
    "CORINE Land Cover 2018 © Avrupa Birliği, Copernicus Arazi İzleme Hizmeti, Avrupa Çevre Ajansı (EEA)",
    "Copernicus veri politikası (kaynak gösterilerek, ücretsiz)",
    "https://land.copernicus.eu/en/products/corine-land-cover",
  ],
  [
    "Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved",
    "Copernicus DEM lisansı (arazi kabartması)",
    "https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf",
  ],
  ["NASA FIRMS (LANCE)", "NASA açık veri politikası", "https://firms.modaps.eosdis.nasa.gov"],
  ["geoBoundaries", "CC BY 4.0", "https://www.geoboundaries.org"],
  ["Natural Earth (komşu ülkelerin kıyıları)", "Kamu malı", "https://www.naturalearthdata.com"],
];

export default async function LicensesPage() {
  // Paylaşım görselinin adresi çalışma ortamından okunur; derlemede üretilen sayfada yanlış kalırdı.
  await connection();
  return (
    <TextPage
      title="Veri lisansları"
      lead="Bu sitedeki hesaplar aşağıdaki açık verilerden üretilir. Lisanslarının istediği atıflar burada toplanır."
    >
      <dl className={styles.credits}>
        {CREDITS.map(([credit, license, href]) => (
          <div key={href}>
            <dt>
              <a href={href} target="_blank" rel="noopener noreferrer">
                {credit}
              </a>
            </dt>
            <dd>{license}</dd>
          </div>
        ))}
      </dl>
    </TextPage>
  );
}
