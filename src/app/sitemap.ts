import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getDataDates, getOverview } from "@/app/_data/pageData";
import { readSiteUrl } from "@/shared/config/serverEnv";

/** Sabit sayfalar ve iller; yerleşim sayfaları illerin listelerinden bulunur. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const site = readSiteUrl();
  if (!site) {
    return [];
  }
  const [provinces, { resultsAt }] = await Promise.all([getOverview(), getDataDates()]);
  const paths = ["/", "/yontem", "/lisanslar", ...provinces.map(({ slug }) => `/harita/${slug}`)];
  return paths.map((path) => ({
    url: new URL(path, site).toString(),
    ...(resultsAt ? { lastModified: resultsAt } : {}),
  }));
}
