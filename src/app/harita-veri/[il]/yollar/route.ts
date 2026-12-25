import { GEOJSON_HEADERS } from "@/app/harita-veri/geoJsonResponse";
import { mainRoadsPath } from "@/features/settlement-map";
import { readApiBaseUrl } from "@/shared/config/serverEnv";

const TIMEOUT_MS = 15_000;

/** İlin ana yolları. Bir megabaytı aşabilir: çözülmeden, geldiği gibi aktarılır. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ il: string }> },
): Promise<Response> {
  const { il } = await params;
  const url = `${readApiBaseUrl()}${mainRoadsPath(il)}`;
  try {
    const upstream = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (upstream.ok) {
      return new Response(upstream.body, { headers: GEOJSON_HEADERS });
    }
    if (upstream.status === 404 || upstream.status === 400) {
      return new Response(null, { status: 404 });
    }
    console.error(`API: ${url}: HTTP ${upstream.status}`);
  } catch (error) {
    console.error(`API: ${url}:`, error);
  }
  return new Response(null, { status: 502 });
}
