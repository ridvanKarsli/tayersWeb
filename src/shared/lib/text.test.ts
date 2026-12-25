import { formatCount, formatDate, formatDistance, formatPercent } from "./format";
import { byName, foldForSearch, searchWords } from "./turkish";

describe("format", () => {
  it("writes numbers, distances and dates in Turkish", () => {
    expect(formatCount(1843, " kişi")).toBe("1.843 kişi");
    expect(formatPercent(0.415)).toBe("%42");
    expect([350, 12_440].map(formatDistance)).toEqual(["350 m", "12,4 km"]);
    expect(formatDate("2026-11-05")).toBe("5 Kasım 2026");
    expect([formatCount(null), formatPercent(null)]).toEqual(["—", "—"]);
  });
});

describe("turkish", () => {
  it("folds case and accents", () => {
    expect(["ÇAMLI", "çamlı", "camli"].map(foldForSearch)).toEqual(["camli", "camli", "camli"]);
  });

  it("drops words that only name the kind of place", () => {
    expect(searchWords("Mesudiye köyü")).toEqual(["mesudiye"]);
    expect(searchWords("köy")).toEqual(["koy"]);
  });

  it("sorts by the Turkish alphabet", () => {
    const names = ["Şavşat", "Yusufeli", "Hopa", "Arhavi"].map((name) => ({ name }));
    expect(names.sort(byName).map(({ name }) => name)).toEqual([
      "Arhavi",
      "Hopa",
      "Şavşat",
      "Yusufeli",
    ]);
  });
});
