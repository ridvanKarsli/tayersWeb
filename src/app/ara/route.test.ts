// @vitest-environment node
import { GET } from "./route";

describe("search address", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shortens the text and keeps no copy of the answer on the server", async () => {
    const fetchImpl = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(() =>
      Promise.resolve(Response.json([])),
    );
    vi.stubGlobal("fetch", fetchImpl);

    const response = await GET(new Request(`http://localhost/ara?q=${"a".repeat(9000)}`));

    expect(response.status).toBe(200);
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(new URL(url ?? "").searchParams.get("q")).toHaveLength(100);
    expect(init?.cache).toBe("no-store");
  });

  it("tells the box when the search cannot be answered", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("fetch failed")));
    expect((await GET(new Request("http://localhost/ara?q=datca"))).status).toBe(502);
  });
});
