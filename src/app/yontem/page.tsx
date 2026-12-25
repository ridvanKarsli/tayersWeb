import type { Metadata } from "next";
import { connection } from "next/server";
import { getDataDates, getOverview, getRiskRules } from "@/app/_data/pageData";
import { MethodView } from "@/features/method";
import { readSiteUrl } from "@/shared/config/serverEnv";

export const metadata: Metadata = {
  title: "Nasıl hesaplanıyor?",
  description:
    "Bağımsız çıkış ve açık alan ne demek, tahliye riski puanı nasıl oluşuyor, hesap neleri bilmiyor, veriler hangi güne ait.",
};

export default async function MethodPage() {
  await connection();
  const [rules, dates, provinces] = await Promise.all([
    getRiskRules(),
    getDataDates(),
    getOverview(),
  ]);
  const examined = provinces.reduce((sum, { settlementCount }) => sum + settlementCount, 0);
  return (
    <main id="icerik">
      <MethodView
        rules={rules}
        dates={dates}
        examined={examined}
        siteUrl={readSiteUrl()?.origin ?? null}
      />
    </main>
  );
}
