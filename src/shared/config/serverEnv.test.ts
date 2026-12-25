import { DEFAULT_API_BASE_URL, readApiBaseUrl, readSiteUrl } from "./serverEnv";

describe("server settings", () => {
  it("falls back to the local backend", () => {
    expect(readApiBaseUrl({})).toBe(DEFAULT_API_BASE_URL);
    expect(readApiBaseUrl({ TAYERS_API_BASE_URL: "  " })).toBe(DEFAULT_API_BASE_URL);
  });

  it("removes trailing slashes", () => {
    expect(readApiBaseUrl({ TAYERS_API_BASE_URL: "http://api:8080/" })).toBe("http://api:8080");
  });

  it.each(["backend:8080", "ftp://backend", "bozuk adres"])("rejects %s", (value) => {
    expect(() => readApiBaseUrl({ TAYERS_API_BASE_URL: value })).toThrow(/TAYERS_API_BASE_URL/);
  });

  it("knows the public address only when it is set", () => {
    expect(readSiteUrl({})).toBeNull();
    expect(readSiteUrl({ TAYERS_SITE_URL: "https://ornek.org" })?.origin).toBe("https://ornek.org");
  });
});
