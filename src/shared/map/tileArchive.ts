import { FetchSource, PMTiles, type RangeResponse } from "pmtiles";
import { readApiBaseUrl } from "@/shared/config/serverEnv";
import { TILE_SET_NAMES, type LayerKind, type MapTiles, type TileSet } from "./tileTypes";

/**
 * Karo kümelerini (PMTiles) backend'den okur; yalnızca sunucu kodundan çağrılır. Dosyanın tamamı
 * inmez: dizin ve karolar `Range` istekleriyle alınır, dizin bellekte kalır. Küme yeniden
 * üretilince ETag değişir ve kütüphane dizini kendisi tazeler.
 */

const TILES_PATH = "/api/v1/tiles";
const TIMEOUT_MS = 10_000;
const NAMES: ReadonlySet<string> = new Set(Object.values(TILE_SET_NAMES));

class TimedFetchSource extends FetchSource {
  override getBytes(
    offset: number,
    length: number,
    signal?: AbortSignal,
    etag?: string,
  ): Promise<RangeResponse> {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    return super.getBytes(
      offset,
      length,
      signal ? AbortSignal.any([signal, timeout]) : timeout,
      etag,
    );
  }
}

const archives = new Map<string, PMTiles>();

async function withArchive<T>(name: string, read: (archive: PMTiles) => Promise<T>): Promise<T> {
  const url = `${readApiBaseUrl()}${TILES_PATH}/${name}`;
  const archive = archives.get(url) ?? new PMTiles(new TimedFetchSource(url));
  archives.set(url, archive);
  try {
    return await read(archive);
  } catch (error) {
    // Kütüphane başarısız dizin isteğini de saklar; bırakılmazsa küme sonradan üretilse bile açılmaz.
    archives.delete(url);
    throw error;
  }
}

/**
 * Karonun PNG baytları; küme bilinmiyorsa ya da karo boşsa `null`.
 *
 * @throws backend'e ulaşılamazsa ya da küme okunamazsa
 */
export async function readTile(
  name: string,
  z: number,
  x: number,
  y: number,
): Promise<Uint8Array | null> {
  if (!NAMES.has(name)) {
    return null;
  }
  const tile = await withArchive(name, (archive) => archive.getZxy(z, x, y));
  return tile ? new Uint8Array(tile.data) : null;
}

/** Kütüphane HTTP kodunu yalnız iletide verir. */
function isNotFound(error: unknown): boolean {
  return error instanceof Error && error.message.endsWith(": 404");
}

async function tileSet(kind: LayerKind): Promise<TileSet | null> {
  const name = TILE_SET_NAMES[kind];
  try {
    return await withArchive(name, async (archive) => {
      // Önce üst veri: küme değiştiyse dizini bu istek tazeler, başlık da yenisinden okunur.
      const metadata = (await archive.getMetadata()) as { version?: unknown } | null;
      const header = await archive.getHeader();
      const version = metadata?.version;
      return {
        name,
        version: typeof version === "string" ? version : (header.etag ?? "0"),
        minZoom: header.minZoom,
        maxZoom: header.maxZoom,
        bounds: [header.minLon, header.minLat, header.maxLon, header.maxLat],
      };
    });
  } catch (error) {
    // Üretilmemiş küme gösterilmez. Okunamayan küme hatadır: orman sessizce eksik kalırsa ormanlık
    // yer ormansız sanılır, üstelik sayfa öyle saklanır.
    if (isNotFound(error)) {
      return null;
    }
    throw error;
  }
}

/** @throws backend'e ulaşılamazsa ya da bir küme okunamazsa */
export async function loadMapTiles(): Promise<MapTiles> {
  const [vegetation, relief, water] = await Promise.all([
    tileSet("vegetation"),
    tileSet("relief"),
    tileSet("water"),
  ]);
  return { vegetation, relief, water };
}
