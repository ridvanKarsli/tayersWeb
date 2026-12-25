import Link from "next/link";
import { RISK_COLORS } from "@/shared/assessment/assessment";
import { riskPartRules, type RiskRules } from "@/shared/assessment/riskRules";
import { formatCount, formatDate, formatDistance, formatPercent } from "@/shared/lib/format";
import { IndependentExitsFigure } from "@/shared/ui/IndependentExitsFigure";
import type { DataDates } from "../domain/dataDates";
import styles from "./MethodView.module.css";

export interface MethodViewProps {
  readonly rules: RiskRules;
  readonly dates: DataDates;
  /** Haritada bulunup incelenen köy ve mahalle sayısı. */
  readonly examined: number;
  /** Sitenin adresi (kaynak gösterme satırı için); bilinmiyorsa yazılmaz. */
  readonly siteUrl: string | null;
}

/** Yöntem sayfası: tanımlar, puanın hesabı, sınırlar, veri günleri ve kaynak gösterme. */
export function MethodView({ rules, dates, examined, siteUrl }: MethodViewProps) {
  return (
    <article className={styles.page}>
      <h1>Nasıl hesaplanıyor?</h1>
      <p className={styles.lead}>
        TAYERS bir yerleşimden orman yangınında yolla çıkmanın ne kadar zor olacağını tahmin eder.
        Yangın çıkma olasılığını ölçmez.
      </p>
      <p className={styles.standing}>
        Bu bir ön taramadır: nereye önce bakılacağını gösterir, resmî tahliye planının yerine
        geçmez. Sonuçlar henüz bağımsız bir saha doğrulamasından geçmedi. Afet anında AFAD ve
        112&apos;nin talimatları geçerlidir.
      </p>

      <nav aria-label="Bu sayfada" className={styles.contents}>
        <ul>
          {SECTIONS.map(([id, title]) => (
            <li key={id}>
              <a href={`#${id}`}>{title}</a>
            </li>
          ))}
        </ul>
      </nav>

      <Section id="bagimsiz-cikis">
        <p>
          Köyden çıkan yolları saymak yetmez: yollar az ileride aynı kavşakta ya da köprüde
          birleşiyorsa orası kapandığında hepsi birden kapanır. Bu yüzden hiçbir kavşağı paylaşmayan
          yolları sayıyoruz.
        </p>
        <IndependentExitsFigure />
        <p>
          Sayım {rules.maxCountedExits}&apos;da durur; {rules.maxCountedExits}+ “
          {rules.maxCountedExits} ya da daha fazla” demektir. Bölünmüş yolun iki yönü kavşak
          paylaşmıyorsa iki çıkış sayılır; yerleşim sayfası bunları ayrıca belirtir.
        </p>
      </Section>

      <Section id="acik-alan">
        <p>
          Yolların nereye kadar izlendiğini belirler. Açık alan; yerleşimden en az{" "}
          {formatDistance(rules.openArea.minDistanceM)} uzakta,{" "}
          {formatDistance(rules.openArea.forestRadiusM)} çevresinde orman payı en çok{" "}
          {formatPercent(rules.openArea.relaxedMaxForestRatio)} olan bir ana ya da bağlantı yolu
          noktasıdır. Yakında böyle bir yer yoksa ilçe merkezinin çevresindeki ana yollar alınır.
        </p>
        <p>
          <strong>Resmî toplanma alanı değildir.</strong> Hesap oraya varınca biter. Oradan ileriye,
          örneğin bir yarımadanın ya da vadinin içindeki açık alandan dışarıya yol olup olmadığı
          hesaplanmaz.
        </p>
      </Section>

      <Section id="kimler">
        <p>
          Risk puanı yalnızca ormanla temaslı yerleşimlere verilir: kenarına{" "}
          {formatDistance(rules.forestContact.edgeDistanceM)} ya da daha yakında orman olan ya da{" "}
          {formatDistance(rules.forestContact.radiusM)} çevresinin en az{" "}
          {formatPercent(rules.forestContact.minRatio)} kadarı orman olan yerleşimlere. Puan
          verilmemesi risk olmadığı anlamına gelmez; çıkış sayısı onlarda da hesaplanır.
        </p>
        <p>
          Orman payı, ağaç ve çalının yangına yatkınlığına göre ağırlıklıdır: çam ormanı ve maki
          tam, geniş yapraklı orman yarım sayılır; sulanan bahçeler sayılmaz.
        </p>
        <p>
          İl ve ülke sayıları resmî köy ve mahalle kaydı olan yerleri kapsar. Kaydı ve nüfusu
          olmayan mezra ile yaylalar haritada ayrıca açılır, sayılara girmez.
          {dates.registeredPlaces !== null && dates.registeredPlaces > examined
            ? ` Resmî listedeki ${formatCount(dates.registeredPlaces)} köy ve mahallenin ${formatCount(examined)} tanesi haritada bulunabildi; kalan ${formatCount(dates.registeredPlaces - examined)} yer sitede yoktur.`
            : null}
        </p>
      </Section>

      <Section id="puan">
        <p>Puan 0 ile 100 arasındadır; aşağıdaki beş bölümün toplamıdır.</p>
        <PointsTable rules={rules} />
        <p>
          Bölümlerin ağırlıkları, eşikler ve sınıf sınırları bu projede verilmiş uzman kararlarıdır;
          geçmiş tahliyelerin verisiyle ölçülüp ayarlanmadı. En ağır bölüm çıkış sayısıdır, çünkü
          tek yol kapandığında öteki koşullar ne olursa olsun yolla çıkılamaz. Çevredeki orman ve
          geçmiş yangınlar yolu değil çevreyi anlattığı için en az ağırlığı taşır. Yayımlanmış bir
          çalışmadan alınan tek ölçü, hane sayısına göre gereken çıkış sayısıdır.
        </p>
        <ClassScale rules={rules} />
        <p>Puan kesirliyse aşağı yuvarlanarak yazılır. Tam sınırdaki puan üst sınıfa girer.</p>
        <p>
          Gereken çıkış sayısı hane sayısına bağlıdır:{" "}
          {rules.requiredExits
            .map(({ maxHouseholds, exits }, index) => {
              const from = (rules.requiredExits[index - 1]?.maxHouseholds ?? 0) + 1;
              const range =
                maxHouseholds === null
                  ? `${formatCount(from)} ve üstü`
                  : `${formatCount(from)}–${formatCount(maxHouseholds)}`;
              return `${range} hane için en az ${exits}`;
            })
            .join(", ")}{" "}
          (Cova, 2005). Hane sayısı, nüfusun ildeki ortalama hane büyüklüğüne bölünmesiyle tahmin
          edilir.
        </p>
        <p>
          Çıkış tablosundaki stabilize yol payı puana girmez. Yol verisinde stabilize, toprak ya da
          orman yolu diye kayıtlı kesimleri gösterir. Yüzeyi kayıtlı olmayan yollar bu paya
          katılmaz; gerçek pay daha yüksek olabilir.
        </p>
      </Section>

      <Section id="sinirlar">
        <p>Hesap şunları bilmez; bu yüzden gerçek durum daha iyi ya da daha kötü olabilir:</p>
        <ul>
          <li>dumanı, rüzgârı, yangının geldiği yönü ve hızını,</li>
          <li>trafiği, kazayı, devrilen ağacı ve tahliyenin ne kadar süreceğini,</li>
          <li>yaz nüfusunu, turistleri ve yolda desteğe ihtiyacı olanları,</li>
          <li>deniz ve hava yoluyla tahliyeyi.</li>
        </ul>
        <p>
          Yollar gönüllülerin hazırladığı açık yol haritasından okunur. Haritada eksik yol varsa
          çıkış sayısı olduğundan az, kapalı ya da geçilmez bir yol açık görünüyorsa olduğundan
          fazla çıkar. Yerleşim sayfalarında verinin şüpheli olduğu yerler ayrıca yazılır.
        </p>
        <p>
          Geçmiş yangınlar uydunun gördüğü sıcak noktalardır. Büyük bir yangın çok sayıda nokta
          olarak görünür; tarla ya da çöp ateşi de nokta olarak görünebilir. Nokta sayısı yangın
          sayısı değildir.
        </p>
      </Section>

      <Section id="gunler">
        <dl className={styles.dates}>
          <Dated label="Son hesap" value={dates.resultsAt ? formatDate(dates.resultsAt) : null} />
          <Dated label="Yol haritası" value={dates.roadsAt ? formatDate(dates.roadsAt) : null} />
          <Dated
            label="Yangın kayıtları"
            value={dates.firesUntil ? `${formatDate(dates.firesUntil)} gününe kadar` : null}
          />
          <Dated
            label="Nüfus"
            value={dates.populationYear ? `${dates.populationYear} yılı` : null}
          />
        </dl>
        <p>
          Orman örtüsü 2021 yılının uydu görüntülerinden, ormanın türü 2018 tarihli arazi
          haritasından gelir. Daha sonra yanan, kesilen ya da yeni dikilen alanlar hesaba yansımaz.
        </p>
        <p>
          Yol ve yangın verisi her gün denetlenir; değişen illerin sonuçları kendiliğinden
          yenilenir. Kaynakların listesi <Link href="/lisanslar">lisanslar sayfasındadır</Link>.
        </p>
      </Section>

      <Section id="kaynak">
        <p>Haberde, raporda ya da sunumda kullanırken:</p>
        <blockquote className={styles.citation}>
          TAYERS (Tahliye Yolu Erişilebilirlik ve Risk Sistemi)
          {dates.resultsAt ? `, ${formatDate(dates.resultsAt)} tarihli hesap` : ""}
          {siteUrl ? `, ${siteUrl}` : ""}
        </blockquote>
        <p>
          Sonuçları “TAYERS&apos;in tahminine göre” diye aktarın; resmî değerlendirme değildirler.
          Haritalarda “© OpenStreetMap katkıda bulunanlar” satırı kalmalıdır.
        </p>
      </Section>

      <Section id="kim">
        <p>
          TAYERS&apos;i <a href="https://www.ridvankarsli.com">Rıdvan Şevki Karslı</a> geliştiriyor.
          AFAD&apos;ın ya da başka bir kamu kurumunun projesi değildir. Kaynak kodu açıktır:{" "}
          <a href="https://github.com/ridvanKarsli/tayers">hesap ve sunucu</a>,{" "}
          <a href="https://github.com/ridvanKarsli/tayers-web">bu site</a>.
        </p>
        <p>Bu site çerez ya da izleme kodu kullanmaz, üyelik istemez.</p>
      </Section>

      <section className={styles.references} aria-labelledby="kaynakca">
        <h2 id="kaynakca">Kaynakça</h2>
        <p>
          Cova, T. J. (2005). Public safety in the urban–wildland interface: Should fire-prone
          communities have a maximum occupancy? <em>Natural Hazards Review</em>, 6(3), 99–108.{" "}
          <a href="https://doi.org/10.1061/(ASCE)1527-6988(2005)6:3(99)">
            doi:10.1061/(ASCE)1527-6988(2005)6:3(99)
          </a>
        </p>
      </section>
    </article>
  );
}

const SECTIONS = [
  ["bagimsiz-cikis", "Bağımsız çıkış nedir?"],
  ["acik-alan", "Açık alan nedir?"],
  ["kimler", "Hangi yerleşimlere puan verilir?"],
  ["puan", "Puan nasıl oluşur?"],
  ["sinirlar", "Neleri hesaba katmıyor?"],
  ["gunler", "Veriler hangi güne ait?"],
  ["kaynak", "Nasıl kaynak gösterilir?"],
  ["kim", "Kim yapıyor?"],
] as const;

function Section({
  id,
  children,
}: {
  readonly id: (typeof SECTIONS)[number][0];
  readonly children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-baslik`} className={styles.section}>
      <h2 id={`${id}-baslik`}>{SECTIONS.find(([key]) => key === id)?.[1]}</h2>
      {children}
    </section>
  );
}

function PointsTable({ rules }: { readonly rules: RiskRules }) {
  return (
    <table className={styles.points}>
      <thead>
        <tr>
          <th scope="col">Bölüm</th>
          <th scope="col">En çok puan</th>
        </tr>
      </thead>
      <tbody>
        {riskPartRules(rules).map(({ part, label, hint, max }) => (
          <tr key={part}>
            <th scope="row">
              {label}
              <span>{hint}</span>
            </th>
            <td>{max}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ClassScale({ rules }: { readonly rules: RiskRules }) {
  return (
    <ul className={styles.classes} aria-label="Risk sınıfları">
      {rules.classes.map(({ name, min, max }, index) => (
        <li key={name} style={{ flexGrow: max - min }}>
          <span style={{ background: RISK_COLORS[name] }} aria-hidden="true" />
          <strong>{name}</strong>
          {index === rules.classes.length - 1 ? `${min} ve üstü` : `${min} – ${max} arası`}
        </li>
      ))}
    </ul>
  );
}

function Dated({ label, value }: { readonly label: string; readonly value: string | null }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value ?? "henüz yüklenmedi"}</dd>
    </div>
  );
}
