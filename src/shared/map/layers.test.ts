import { landAreas, mapTiles } from "@/testing/fixtures";
import { ResetControl } from "./controls";
import { exitColor, exitLineLayers, exitOffset } from "./exits";
import { landFeatures } from "./land";
import { NO_TILES, presentLayers, tileLayerSpec, tileSource } from "./layers";

describe("tile layers", () => {
  it("draws relief under forest, water on top, and skips missing sets", () => {
    expect(presentLayers(mapTiles())).toEqual(["relief", "vegetation", "water"]);
    expect(presentLayers({ ...NO_TILES, water: mapTiles().water })).toEqual(["water"]);
  });

  it("addresses tiles by set name and version", () => {
    expect(tileSource(mapTiles().relief!)).toMatchObject({
      tiles: ["/karolar/arazi/{z}/{x}/{y}?v=arazi-v1"],
      maxzoom: 12,
    });
  });

  it("darkens only water in the dark theme", () => {
    expect(tileLayerSpec("water", 1, 0, true).paint).toHaveProperty("raster-brightness-max");
    expect(tileLayerSpec("relief", 1, 0, true).paint).not.toHaveProperty("raster-brightness-max");
  });
});

describe("exit lines", () => {
  it("spreads lines symmetrically and never far from the road", () => {
    expect([1, 2].map((number) => exitOffset(number, 2))).toEqual([-2, 2]);
    expect(exitOffset(10, 10) - exitOffset(1, 10)).toBeCloseTo(24);
    expect(exitOffset(1, 1)).toBe(0);
  });

  it("gives each exit a colour and draws its casing underneath", () => {
    expect(exitColor(11)).toBe(exitColor(1));
    const layers = exitLineLayers({ id: "a", source: "s", number: 1, count: 1 });
    expect(layers.map(({ id }) => id)).toEqual(["a-casing", "a"]);
  });
});

describe("landFeatures", () => {
  it("puts neighbours under the province and names every district", () => {
    const roles = landFeatures(landAreas()).features.map(({ properties }) => properties.role);
    expect(roles).toEqual(["neighbor", "neighbor-name", "province", "district", "district-name"]);
  });
});

describe("ResetControl", () => {
  it("offers a labelled button", () => {
    const reset = vi.fn();
    const control = new ResetControl(reset);
    const element = control.onAdd();
    document.body.append(element);
    element.querySelector("button")!.click();
    expect(element.querySelector("button")).toHaveAccessibleName("Haritayı başa al");
    expect(reset).toHaveBeenCalledOnce();
    control.onRemove();
    expect(document.body).not.toContainElement(element);
  });
});
