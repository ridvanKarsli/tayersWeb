import { readTile } from "@/shared/map/tileArchive";

const MAX_ZOOM = 22;

/**
 * Harita karosu: `/karolar/{orman|arazi|su}/{z}/{x}/{y}`. Karo yoksa (deniz, ormansız alan) 204
 * döner; harita bunu boş karo sayar. Adres kümenin sürümünü (`?v=`) taşır; sürüm değişince adres de
 * değişir, bu yüzden karo uzun süre önbelleklenir.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ kume: string; z: string; x: string; y: string }> },
): Promise<Response> {
  const { kume, z, x, y } = await params;
  const [zoom = -1, column = -1, row = -1] = [z, x, y].map(Number);
  const inRange = (value: number, limit: number): boolean =>
    Number.isInteger(value) && value >= 0 && value < limit;
  if (!inRange(zoom, MAX_ZOOM + 1) || !inRange(column, 2 ** zoom) || !inRange(row, 2 ** zoom)) {
    return new Response(null, { status: 400 });
  }
  let tile: Uint8Array | null;
  try {
    tile = await readTile(kume, zoom, column, row);
  } catch (error) {
    console.error(`Karo okunamadı: ${kume}/${z}/${x}/${y}:`, error);
    return new Response(null, { status: 502, headers: { "cache-control": "no-store" } });
  }
  const versioned = new URL(request.url).searchParams.has("v");
  const cache = versioned ? "public, max-age=2592000, immutable" : "public, max-age=300";
  if (!tile) {
    return new Response(null, { status: 204, headers: { "cache-control": cache } });
  }
  return new Response(tile as BodyInit, {
    headers: { "content-type": "image/png", "cache-control": cache },
  });
}
