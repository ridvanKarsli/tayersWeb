"use client";

import Link from "next/link";
import { TextPage } from "@/shared/ui/TextPage";

/** Veri yüklenemediğinde açılan sayfa; ayrıntı sunucu günlüğündedir. */
export default function ErrorPage() {
  return (
    <TextPage
      title="Bu sayfa şu an açılamıyor"
      lead="Bilgiler sunucudan alınamadı. Birkaç dakika sonra yeniden deneyin."
    >
      <p>
        <button type="button" className="button" onClick={() => window.location.reload()}>
          Yeniden dene
        </button>
      </p>
      <p>
        <Link href="/">Ana sayfa</Link>
      </p>
    </TextPage>
  );
}
