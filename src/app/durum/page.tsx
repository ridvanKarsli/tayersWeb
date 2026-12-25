import type { Metadata } from "next";
import { connection } from "next/server";
import { createHttpSystemStatusRepository, SystemStatusPanel } from "@/features/system-status";
import { readApiBaseUrl } from "@/shared/config/serverEnv";
import { createApiClient } from "@/shared/http/apiClient";
import { TextPage } from "@/shared/ui/TextPage";

export const metadata: Metadata = {
  title: "Sistem durumu",
  robots: { index: false, follow: false },
};

/** İşletim sayfası: önbelleksiz okur, API kapalıyken de açılır ve bunu yazar. */
export default async function StatusPage() {
  await connection();
  const repository = createHttpSystemStatusRepository(
    createApiClient({ baseUrl: readApiBaseUrl() }),
  );
  return (
    <TextPage
      title="Sistem durumu"
      lead="Sunucu, veritabanı ve veri kaynakları. İşletim içindir, menüde bağlantısı yoktur."
    >
      <SystemStatusPanel result={await repository.fetchStatus()} />
    </TextPage>
  );
}
