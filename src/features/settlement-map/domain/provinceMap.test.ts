import { point, provinceMap } from "@/testing/fixtures";
import {
  filterCounts,
  isFiltered,
  matchesFilter,
  NO_FILTER,
  toggled,
  viewFromParams,
  viewToParams,
} from "./mapFilter";
import { searchSettlements, sortSettlements, summarizeDistricts } from "./provinceMap";

const mesudiye = point();
const bitez = point({
  id: 2,
  name: "Bitez",
  slug: "bitez",
  districtName: "Bodrum",
  districtSlug: "bodrum",
  population: 9000,
  nodeDisjointExits: 1,
  riskScore: 70,
  riskClass: "Çok yüksek",
});
const hamlet = point({
  id: 3,
  name: "Adsız mezra",
  slug: "adsiz-mezra",
  kind: "HAMLET",
  population: null,
  nodeDisjointExits: null,
  riskScore: null,
  riskClass: null,
  status: "NOT_EVALUATED",
});
const all = [mesudiye, bitez, hamlet];

describe("searchSettlements", () => {
  const names = (query: string) => searchSettlements(all, query).map(({ name }) => name);

  it.each(["MESUDİYE", "mesudiye köyü", "Datça Mesudiye", "sudi"])("finds %s", (query) => {
    expect(names(query)).toEqual(["Mesudiye"]);
  });

  it("does not match a place in another district", () => {
    expect(names("Bodrum Mesudiye")).toEqual([]);
    expect(names("  ")).toEqual([]);
  });

  it("prefers names that start with the text", () => {
    const points = ["Akkaya", "Yeni Kaya", "Kayabaşı"].map((name, id) => point({ id, name }));
    expect(searchSettlements(points, "kaya").map(({ name }) => name)).toEqual([
      "Kayabaşı",
      "Yeni Kaya",
      "Akkaya",
    ]);
    expect(searchSettlements(points, "kaya", 1)).toHaveLength(1);
  });
});

describe("lists", () => {
  it("orders by risk, population and name, unknown values last", () => {
    const ids = (order: Parameters<typeof sortSettlements>[1]) =>
      sortSettlements(all, order).map(({ id }) => id);
    expect(ids("risk")).toEqual([2, 1, 3]);
    expect(ids("population")).toEqual([2, 1, 3]);
    expect(ids("name")).toEqual([3, 2, 1]);
  });

  it("summarizes districts", () => {
    const [first] = summarizeDistricts(provinceMap().districts, all);
    expect(first).toMatchObject({ name: "Bodrum", total: 1, highRisk: 1, singleExit: 1 });
  });
});

describe("filter", () => {
  it("hides hamlets until asked", () => {
    expect(all.filter((p) => matchesFilter(p, NO_FILTER))).toHaveLength(2);
    expect(all.filter((p) => matchesFilter(p, { ...NO_FILTER, hamlets: true }))).toHaveLength(3);
    expect(isFiltered({ ...NO_FILTER, hamlets: true })).toBe(false);
  });

  it("counts what each option would add under the other filters", () => {
    const counts = filterCounts(all, { ...NO_FILTER, riskGroups: new Set(["Çok yüksek"]) });
    expect(counts.risk.get("Yüksek")).toBe(1);
    expect(counts.exits.get("2")).toBeUndefined();
    expect(counts.exits.get("1")).toBe(1);
  });

  it("survives a round trip through the page address", () => {
    const map = provinceMap(all);
    const view = {
      filter: {
        districtSlug: "bodrum",
        riskGroups: toggled(NO_FILTER.riskGroups, "Düşük"),
        exitBuckets: new Set(["1", "none"] as const),
        hamlets: true,
      },
      selectedId: 2,
      order: "population" as const,
    };
    const params = viewToParams(view, map);
    expect(params.toString()).toBe(
      "ilce=bodrum&risk=orta.yuksek.cok-yuksek.puansiz&cikis=1.yok&mezra=1&sira=nufus&yer=bodrum.bitez",
    );
    expect(viewFromParams(params, map)).toEqual(view);
  });

  it("ignores unknown values in the address", () => {
    const view = viewFromParams(new URLSearchParams("ilce=yok&risk=mor&yer=x"), provinceMap(all));
    expect(view).toEqual({
      filter: { ...NO_FILTER, riskGroups: new Set() },
      selectedId: null,
      order: "risk",
    });
    expect(
      viewToParams(
        { filter: NO_FILTER, selectedId: null, order: "risk" },
        provinceMap(),
      ).toString(),
    ).toBe("");
  });
});
