import { liveApi } from "@/app/_data/pageData";
import { createHttpPlaceRepository, searchPlaces } from "@/features/place-search";
import { RESULTS_FRESH_S } from "@/shared/config/freshness";

/** En uzun yer adından uzun metin aranmaz. */
const MAX_QUERY_LENGTH = 100;

/** Arama kutusunun adresi: `/ara?q=mesudiye`. */
export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams.get("q")?.slice(0, MAX_QUERY_LENGTH) ?? "";
  const result = await searchPlaces(createHttpPlaceRepository(liveApi()), query, request.signal);
  return result.ok
    ? Response.json(result.value, {
        headers: { "cache-control": `public, max-age=${RESULTS_FRESH_S}` },
      })
    : new Response(null, { status: 502 });
}
