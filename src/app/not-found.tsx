import type { Metadata } from "next";
import Link from "next/link";
import { SiteSearch } from "@/app/_components/SiteSearch";
import { TextPage } from "@/shared/ui/TextPage";

export const metadata: Metadata = { title: "Sayfa bulunamadı" };

export default function NotFound() {
  return (
    <TextPage
      title="Sayfa bulunamadı"
      lead="Bu adreste bir il ya da yerleşim yok; adres değişmiş olabilir. Adını arayarak bulabilirsiniz."
    >
      <SiteSearch size="large" />
      <p>
        <Link href="/#iller">Bütün iller</Link>
      </p>
    </TextPage>
  );
}
