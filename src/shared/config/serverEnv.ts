/** Sunucu tarafı ortam değişkenleri; tarayıcıya gönderilmez. */

type Env = Readonly<Record<string, string | undefined>>;

/** Backend'in `docker compose` ile açtığı yerel adres. */
export const DEFAULT_API_BASE_URL = "http://localhost:18080";

/**
 * API'nin kök adresi (`TAYERS_API_BASE_URL`), sondaki "/" olmadan.
 *
 * @throws Error değer geçerli bir http(s) adresi değilse: yanlış ayarla sessizce çalışmaktansa
 *   açıkça durulur
 */
export function readApiBaseUrl(env: Env = process.env): string {
  return (readUrl(env, "TAYERS_API_BASE_URL")?.toString() ?? DEFAULT_API_BASE_URL).replace(
    /\/+$/,
    "",
  );
}

/**
 * Sitenin dışarıdan görünen adresi (`TAYERS_SITE_URL`). Paylaşım görselleri ve site haritası tam
 * adres ister; tanımlı değilse `null`.
 */
export function readSiteUrl(env: Env = process.env): URL | null {
  return readUrl(env, "TAYERS_SITE_URL");
}

function readUrl(env: Env, name: string): URL | null {
  const raw = env[name]?.trim();
  if (!raw) {
    return null;
  }
  const url = URL.parse(raw);
  if (url === null || (url.protocol !== "http:" && url.protocol !== "https:")) {
    throw new Error(`${name} geçerli bir http(s) adresi değil: "${raw}"`);
  }
  return url;
}
