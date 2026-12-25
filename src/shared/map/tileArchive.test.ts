// @vitest-environment node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { GET } from "@/app/karolar/[kume]/[z]/[x]/[y]/route";
import { loadMapTiles, readTile } from "./tileArchive";

/** `testing/data/tiles.pmtiles`: z12 2355/1606 ve z13 4710/3212 karoları, sürüm "test-v1". */
const FIXTURE = path.join(__dirname, "../../testing/data/tiles.pmtiles");

interface FakeBackend {
  readonly names: Set<string>;
  etag: string;
}

/** `Range` isteklerini yanıtlayan backend sahtesi. Her test ayrı adres kullanır (dizin önbelleği). */
async function fakeBackend(host: string, names: readonly string[]): Promise<FakeBackend> {
  const file = await readFile(FIXTURE);
  const backend: FakeBackend = { names: new Set(names), etag: '"v1"' };
  vi.stubEnv("TAYERS_API_BASE_URL", `http://${host}`);
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const name = new URL(url).pathname.replace("/api/v1/tiles/", "");
    if (!backend.names.has(name)) {
      return new Response(null, { status: 404 });
    }
    const range = new Headers(init.headers).get("range") ?? "";
    const [start = 0, end = 0] = range.replace("bytes=", "").split("-").map(Number);
    return new Response(file.subarray(start, end + 1), {
      status: 206,
      headers: { etag: backend.etag },
    });
  });
  return backend;
}

function requestTile(kume: string, z: string, x: string, y: string, query = "") {
  const url = `http://localhost/karolar/${kume}/${z}/${x}/${y}${query}`;
  return GET(new Request(url), { params: Promise.resolve({ kume, z, x, y }) });
}

describe("tile archive", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("lists the tile sets that exist with their version and zooms", async () => {
    await fakeBackend("listeler", ["orman"]);
    const tiles = await loadMapTiles();
    expect(tiles.vegetation).toEqual({
      name: "orman",
      version: "test-v1",
      minZoom: 12,
      maxZoom: 13,
      bounds: [27, 36, 28, 37],
    });
    expect(tiles.relief).toBeNull();
  });

  it("reads tiles and answers missing ones as empty", async () => {
    await fakeBackend("okuma", ["orman", "arazi"]);
    expect((await readTile("arazi", 13, 4710, 3212))?.slice(1, 4)).toEqual(
      new Uint8Array([0x50, 0x4e, 0x47]), // "PNG"
    );
    expect(await readTile("arazi", 13, 1, 1)).toBeNull();
    expect(await readTile("uydu", 13, 4710, 3212)).toBeNull();
  });

  it("finds a tile set that is generated later", async () => {
    const backend = await fakeBackend("sonradan", []);
    expect((await loadMapTiles()).vegetation).toBeNull();
    backend.names.add("orman");
    expect((await loadMapTiles()).vegetation?.version).toBe("test-v1");
  });

  it("fails instead of hiding a tile set that cannot be read", async () => {
    await fakeBackend("kesinti", ["orman"]);
    vi.stubGlobal("fetch", async () => new Response(null, { status: 503 }));
    await expect(loadMapTiles()).rejects.toThrow("503");
  });

  it("keeps reading after a tile set is regenerated", async () => {
    const backend = await fakeBackend("yenilenen", ["orman"]);
    expect(await readTile("orman", 13, 4710, 3212)).not.toBeNull();
    backend.etag = '"v2"';
    expect(await readTile("orman", 13, 4710, 3212)).not.toBeNull();
  });

  it("serves tiles over http with long caching for versioned addresses", async () => {
    await fakeBackend("http", ["orman"]);
    const tile = await requestTile("orman", "13", "4710", "3212", "?v=test-v1");
    expect(tile.status).toBe(200);
    expect(tile.headers.get("content-type")).toBe("image/png");
    expect(tile.headers.get("cache-control")).toContain("immutable");
    expect((await requestTile("orman", "13", "1", "1")).status).toBe(204);
    expect((await requestTile("orman", "x", "1", "1")).status).toBe(400);
  });

  it("does not cache failures of the backend", async () => {
    await fakeBackend("hata", []);
    const response = await requestTile("orman", "13", "4710", "3212", "?v=test-v1");
    expect(response.status).toBe(502);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
