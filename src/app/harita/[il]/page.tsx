import type { Metadata } from "next";
import { provinceMapUrls } from "@/app/_data/mapUrls";
import { getProvinceMap } from "@/app/_data/pageData";
import { ProvinceMapView } from "@/features/settlement-map";
import { formatCount } from "@/shared/lib/format";
import { loadMapTiles } from "@/shared/map/tileArchive";

interface Props {
  readonly params: Promise<{ readonly il: string }>;
}

/** Sayfa ilk ziyarette üretilir ve birkaç dakika saklanır (`RESULTS_FRESH_S` ile aynı süre). */
export const revalidate = 300;

export function generateStaticParams(): { il: string }[] {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { province } = await getProvinceMap((await params).il);
  return {
    title: `${province.name} haritası`,
    description: `${province.name} ilindeki ${formatCount(province.settlementCount)} köy ve mahallenin bağımsız çıkış yolu sayısı ve orman yangınında tahliye riski; öncelik listesi ve ilçe karşılaştırması.`,
  };
}

export default async function ProvinceMapPage({ params }: Props) {
  const map = await getProvinceMap((await params).il);
  return (
    <main id="icerik">
      <ProvinceMapView
        map={map}
        urls={provinceMapUrls(map.province.slug)}
        tiles={await loadMapTiles()}
      />
    </main>
  );
}
