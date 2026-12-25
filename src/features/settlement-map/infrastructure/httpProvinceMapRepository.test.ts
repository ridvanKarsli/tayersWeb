import { landAreas, point, provinceMap, stubApi } from "@/testing/fixtures";
import { createHttpProvinceMapRepository, mainRoadsPath } from "./httpProvinceMapRepository";

const MAP = "/api/v1/provinces/mugla/map";
const NEIGHBORS = "/api/v1/provinces/mugla/neighbors";
const land = landAreas();
const map = provinceMap([point()]);
const body = {
  ...map,
  boundary: land.province.boundary,
  districts: [...map.districts].reverse().map((d) => ({ ...land.districts[0], ...d })),
};

describe("createHttpProvinceMapRepository", () => {
  it("reads the province without boundaries, districts in Turkish order", async () => {
    const result = await createHttpProvinceMapRepository(stubApi({ [MAP]: body })).loadProvinceMap(
      "mugla",
    );
    expect(result).toEqual({ ok: true, value: map });
  });

  it("joins the province's own boundaries with its neighbours", async () => {
    const repository = createHttpProvinceMapRepository(
      stubApi({ [MAP]: body, [NEIGHBORS]: land.neighbors }),
    );
    const result = await repository.loadLand("mugla");
    expect(result.ok && result.value.province.boundary).toEqual(land.province.boundary);
    expect(result.ok && result.value.neighbors).toEqual(land.neighbors);
  });

  it("passes on what is missing", async () => {
    const missing = { ok: false, error: "not-found" };
    await expect(createHttpProvinceMapRepository(stubApi({})).loadLand("x")).resolves.toEqual(
      missing,
    );
    await expect(
      createHttpProvinceMapRepository(stubApi({ [MAP]: body })).loadLand("mugla"),
    ).resolves.toEqual(missing);
    expect(mainRoadsPath("a b")).toBe("/api/v1/provinces/a%20b/roads");
  });
});
