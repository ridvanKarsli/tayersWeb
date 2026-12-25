import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "@fontsource-variable/archivo/wdth.css";
import "maplibre-gl/dist/maplibre-gl.css";
import { HeaderSearch } from "@/app/_components/HeaderSearch";
import { readSiteUrl } from "@/shared/config/serverEnv";
import { Logo } from "@/shared/ui/Logo";
import "./globals.css";

const NAME = "TAYERS";

export async function generateMetadata(): Promise<Metadata> {
  const site = readSiteUrl();
  return {
    ...(site ? { metadataBase: site } : {}),
    title: {
      default: `${NAME}: Köyünüz bir yangında kaç yoldan çıkabilir?`,
      template: `%s | ${NAME}`,
    },
    description:
      "Türkiye'deki köy ve mahallelerin kaç bağımsız çıkış yolu olduğunu ve orman yangınında tahliye riskini gösteren harita.",
    openGraph: { siteName: NAME, locale: "tr_TR", type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#13201c" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const site = readSiteUrl();
  return (
    <html lang="tr">
      <body>
        <a href="#icerik" className="skip-link">
          İçeriğe geç
        </a>
        <header className="site-header">
          <Link href="/" className="site-brand">
            <Logo />
          </Link>
          <HeaderSearch />
          <nav aria-label="Ana menü" className="site-nav">
            <Link href="/#iller">İller</Link>
            <Link href="/yontem">Yöntem</Link>
          </nav>
        </header>
        {children}
        <footer className="site-footer">
          <p>
            Sonuçlar afet öncesi planlama için yapılmış tahminlerdir, resmî değerlendirme değildir.
            Afet anında AFAD ve 112&apos;nin talimatlarına uyun.
          </p>
          {site ? <p className="print-only">{site.host}</p> : null}
          <nav aria-label="Alt menü">
            <Link href="/yontem">Nasıl hesaplanıyor?</Link>
            <Link href="/lisanslar">Veri lisansları</Link>
            <span>
              Geliştiren: <a href="https://www.ridvankarsli.com">Rıdvan Şevki Karslı</a>
            </span>
          </nav>
        </footer>
      </body>
    </html>
  );
}
