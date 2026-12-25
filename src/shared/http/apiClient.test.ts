import { z } from "zod";
import { createApiClient, type FetchLike } from "./apiClient";

const Schema = z.object({ a: z.number() });

describe("createApiClient", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  beforeEach(() => log.mockClear());
  const get = (fetchImpl: FetchLike, timeoutMs = 1000) =>
    createApiClient({ baseUrl: "http://api", fetchImpl, timeoutMs }).get("/x", Schema);

  it("returns the validated body", async () => {
    const fetchImpl = vi.fn(() => Promise.resolve(Response.json({ a: 1, b: 2 })));
    await expect(get(fetchImpl)).resolves.toEqual({ ok: true, value: { a: 1 } });
    expect(fetchImpl).toHaveBeenCalledWith(
      "http://api/x",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("asks the server cache to keep the answer when told so", async () => {
    const fetchImpl = vi.fn(() => Promise.resolve(Response.json({ a: 1 })));
    await createApiClient({ baseUrl: "", fetchImpl, revalidateS: 60 }).get("/x", Schema);
    expect(fetchImpl).toHaveBeenCalledWith(
      "/x",
      expect.objectContaining({ next: { revalidate: 60 } }),
    );
  });

  it.each([404, 400])("reports a record without address (%i) without logging", async (status) => {
    await expect(get(() => Promise.resolve(new Response(null, { status })))).resolves.toEqual({
      ok: false,
      error: "not-found",
    });
    expect(log).not.toHaveBeenCalled();
  });

  it.each<[string, FetchLike, string, string]>([
    [
      "server error",
      () => Promise.resolve(new Response("", { status: 503 })),
      "unreachable",
      "HTTP 503",
    ],
    [
      "network failure",
      () => Promise.reject(new TypeError("fetch failed")),
      "unreachable",
      "fetch failed",
    ],
    ["broken JSON", () => Promise.resolve(new Response("<html>")), "invalid-response", "JSON"],
    ["contract change", () => Promise.resolve(Response.json({ a: "1" })), "invalid-response", "a:"],
  ])("logs the cause of a %s", async (_, fetchImpl, error, cause) => {
    await expect(get(fetchImpl)).resolves.toEqual({ ok: false, error });
    expect(log).toHaveBeenCalledWith(expect.stringContaining(cause));
  });

  const neverAnswers: FetchLike = (_, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason as Error));
    });

  it("gives up after the timeout", async () => {
    await expect(get(neverAnswers, 10)).resolves.toEqual({ ok: false, error: "unreachable" });
  });

  it("stays silent when the visitor cancels the request", async () => {
    const controller = new AbortController();
    const pending = createApiClient({ baseUrl: "", fetchImpl: neverAnswers }).get(
      "/x",
      Schema,
      controller.signal,
    );
    controller.abort();
    await pending;
    expect(log).not.toHaveBeenCalled();
  });
});
