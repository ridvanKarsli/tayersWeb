import type { Metadata } from "next";
import { detailMapUrls } from "@/app/_data/mapUrls";
import { getRiskRules, getSettlement } from "@/app/_data/pageData";
import { pageDescription, SettlementDetailView } from "@/features/settlement-detail";
import { loadMapTiles } from "@/shared/map/tileArchive";

interface Address {
  readonly il: string;
  readonly ilce: string;
  readonly ad: string;
}

interface Props {
  readonly params: Promise<Address>;
}

/** Sayfa ilk ziyarette üretilir ve birkaç dakika saklanır (`RESULTS_FRESH_S` ile aynı süre). */
export const revalidate = 300;

export function generateStaticParams(): Address[] {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { il, ilce, ad } = await params;
  const detail = await getSettlement(il, ilce, ad);
  const { name, districtName, provinceName } = detail.settlement;
  return {
    title: `${name}, ${districtName} / ${provinceName}`,
    description: pageDescription(detail),
  };
}

export default async function SettlementPage({ params }: Props) {
  const { il, ilce, ad } = await params;
  const [detail, rules, tiles] = await Promise.all([
    getSettlement(il, ilce, ad),
    getRiskRules(),
    loadMapTiles(),
  ]);
  return (
    <main id="icerik">
      <SettlementDetailView
        detail={detail}
        rules={rules}
        urls={detailMapUrls(il, ilce, ad)}
        tiles={tiles}
      />
    </main>
  );
}
