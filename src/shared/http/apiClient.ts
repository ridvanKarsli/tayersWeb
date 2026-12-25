import type { z } from "zod";
import { err, ok, type Loaded, type LoadFailure } from "@/shared/lib/result";

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface ApiClientOptions {
  readonly baseUrl: string;
  /** Yanıtın sunucuda saklanacağı süre (saniye); verilmezse her istek API'ye gider. */
  readonly revalidateS?: number;
  readonly timeoutMs?: number;
  readonly fetchImpl?: FetchLike;
}

export interface ApiClient {
  /** Yanıtı şemaya göre doğrular; beklenen başarısızlığı döndürür ve nedenini günlüğe yazar. */
  get<T>(path: string, schema: z.ZodType<T>, signal?: AbortSignal): Promise<Loaded<T>>;
}

const DEFAULT_TIMEOUT_MS = 10_000;

export function createApiClient({
  baseUrl,
  revalidateS,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fetchImpl = fetch,
}: ApiClientOptions): ApiClient {
  return {
    async get(path, schema, signal) {
      const url = `${baseUrl}${path}`;
      const timeout = AbortSignal.timeout(timeoutMs);
      const fail = (failure: LoadFailure, reason: unknown) => {
        // Ziyaretçinin vazgeçtiği istek (yeni harf yazdı) hata değildir.
        if (!signal?.aborted) {
          console.error(
            `API: ${url}: ${reason instanceof Error ? reason.message : String(reason)}`,
          );
        }
        return err(failure);
      };

      let text: string;
      try {
        const response = await fetchImpl(url, {
          headers: { accept: "application/json" },
          ...(revalidateS === undefined
            ? { cache: "no-store" as const }
            : { next: { revalidate: revalidateS } }),
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        });
        // 400: adres hiçbir kaydın adresi olamayacak kadar bozuk.
        if (response.status === 404 || response.status === 400) {
          return err("not-found");
        }
        if (!response.ok) {
          return fail("unreachable", `HTTP ${response.status}`);
        }
        text = await response.text();
      } catch (cause) {
        return fail("unreachable", cause);
      }

      let body: unknown;
      try {
        body = JSON.parse(text);
      } catch (cause) {
        return fail("invalid-response", cause);
      }
      const parsed = schema.safeParse(body);
      if (parsed.success) {
        return ok(parsed.data);
      }
      const [issue] = parsed.error.issues;
      return fail("invalid-response", `${issue?.path.join(".")}: ${issue?.message}`);
    },
  };
}
