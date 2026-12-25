import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { readSiteUrl } from "@/shared/config/serverEnv";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const site = readSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/durum", "/ara", "/harita-veri/", "/karolar/"],
    },
    ...(site ? { sitemap: new URL("/sitemap.xml", site).toString() } : {}),
  };
}
