import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { NO_TILES, type MapTiles } from "@/shared/map/layers";
import { fakeMaplibreModule, lastMap, openPopups, resetFakeMaplibre } from "@/testing/fakeMaplibre";
import { mapTiles, point, provinceMap } from "@/testing/fixtures";
import { ProvinceMapView } from "./ProvinceMapView";

vi.mock("maplibre-gl", () => fakeMaplibreModule);

const settlements = [
  point({ id: 1 }),
  point({
    id: 2,
    name: "Bitez",
    slug: "bitez",
    districtName: "Bodrum",
    districtSlug: "bodrum",
    lon: 27.38,
    riskClass: "Düşük",
    riskScore: 10,
    nodeDisjointExits: 3,
  }),
  point({
    id: 3,
    name: "Adsız mezra",
    slug: "adsiz-mezra",
    kind: "HAMLET",
    population: null,
    nodeDisjointExits: null,
    riskClass: null,
    riskScore: null,
    status: "NOT_EVALUATED",
  }),
];
const URLS = { land: "/l", roads: "/r", exits: "/e" };

async function renderView(tiles: MapTiles = mapTiles(), points = settlements) {
  render(<ProvinceMapView map={provinceMap(points)} urls={URLS} tiles={tiles} />);
  await waitFor(() => expect(lastMap()).toBeDefined());
  const map = lastMap();
  act(() => map.fire("load"));
  return map;
}

function shownIds(): number[] {
  const data = lastMap().getSource("settlements")?.data as {
    features: { properties: { id: number } }[];
  };
  return data.features.map(({ properties }) => properties.id);
}

const popupNames = (): (string | null | undefined)[] =>
  openPopups().map(({ content }) => content?.querySelector("strong")?.textContent);

const search = (): HTMLElement => screen.getByRole("combobox", { name: /ilde köy/ });

function find(text: string): void {
  fireEvent.change(search(), { target: { value: text } });
  fireEvent.keyDown(search(), { key: "Enter" });
}

function clickMap(x: number, y: number, layers: Record<string, unknown[]>): void {
  const map = lastMap();
  map.rendered.clear();
  Object.entries(layers).forEach(([id, hits]) => map.rendered.set(id, hits));
  act(() => map.fire("click", { point: { x, y }, lngLat: [x / 100, y / 100] }));
}

const hit = (id: number, lon: number) => ({
  geometry: { type: "Point", coordinates: [lon, 36.7] },
  properties: { id },
});

describe("ProvinceMapView", () => {
  beforeEach(() => {
    resetFakeMaplibre();
    window.history.replaceState(null, "", "/harita/mugla");
  });
  afterEach(() => vi.unstubAllGlobals());

  it("loads its layers from the site's own addresses and leaves hamlets out", async () => {
    const map = await renderView();
    expect(map.getSource("land")?.data).toBe("/l");
    expect(map.getSource("roads")?.data).toBe("/r");
    expect(shownIds()).toEqual([1, 2]);
    expect(screen.getByText("2 köy ve mahalle")).toBeInTheDocument();
  });

  it("opens places chosen one after another", async () => {
    await renderView();
    find("mesudiye köyü");
    expect(popupNames()).toEqual(["Mesudiye"]);
    find("bitez");
    expect(popupNames()).toEqual(["Bitez"]);
    expect(search()).toHaveValue("Bitez");
    expect(lastMap().getSource("selected-exits")?.data).toBe("/e/bodrum/bitez");
    expect(window.location.search).toBe("?yer=bodrum.bitez");
  });

  it("forgets the selection when the visitor closes the popup", async () => {
    await renderView();
    find("bitez");
    act(() => void openPopups()[0]?.remove());
    expect(search()).toHaveValue("");
    expect(lastMap().getSource("selected-exits")).toBeUndefined();
  });

  it("picks the nearest point around a touch, and links to a neighbour province", async () => {
    await renderView();
    clickMap(2745, 3670, { "settlement-points": [hit(1, 27.57), hit(2, 27.38)] });
    expect(popupNames()).toEqual(["Bitez"]);
    clickMap(2900, 3670, { "neighbor-fill": [{ properties: { name: "Aydın", slug: "aydin" } }] });
    expect(popupNames()).toEqual(["Aydın"]);
    expect(openPopups()[0]?.content?.querySelector("a")).toHaveAttribute("href", "/harita/aydin");
  });

  it("shows a hint under the mouse", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const map = await renderView();
    const event = { point: { x: 2757, y: 3670 } };
    map.rendered.set("settlement-points", [hit(1, 27.57)]);
    act(() => map.fire("mousemove", event));
    act(() => map.fire("mousemove", event));
    expect(popupNames()).toEqual(["Mesudiye"]);
    expect(map.canvas.style.cursor).toBe("pointer");
    act(() => map.fire("mouseout"));
    expect(openPopups()).toHaveLength(0);
  });

  it("filters the map and the list together and keeps the filter in the address", async () => {
    await renderView();
    fireEvent.click(screen.getByRole("tab", { name: "Süzgeç" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /^Düşük/ }));
    expect(shownIds()).toEqual([1]);
    expect(window.location.search).toContain("risk=");
    fireEvent.click(screen.getByRole("checkbox", { name: /^2 çıkış/ }));
    expect(shownIds()).toEqual([]);
    expect(screen.getByText(/Süzgece uyan yerleşim yok/)).toBeInTheDocument();
    find("bitez");
    expect(shownIds()).toEqual([2]);
    fireEvent.click(screen.getByRole("button", { name: "Süzgeçleri temizle" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Mezra ve yayla/ }));
    expect(shownIds()).toEqual([1, 2, 3]);
    fireEvent.change(screen.getByRole("combobox", { name: "İlçe" }), {
      target: { value: "datca" },
    });
    expect(shownIds()).toEqual([1, 3, 2]);
  });

  it("restores the view from the address", async () => {
    window.history.replaceState(null, "", "/harita/mugla?ilce=bodrum");
    await renderView();
    expect(shownIds()).toEqual([2]);
    expect(screen.getByText(/1 \/ 2 yerleşim gösteriliyor: Bodrum ilçesi/)).toBeInTheDocument();
  });

  it("lists places by priority, links to them and shows them on the map", async () => {
    await renderView();
    const items = () => within(screen.getByRole("tabpanel")).getAllByRole("link");
    expect(items().map((link) => link.getAttribute("href"))).toEqual([
      "/yerlesim/mugla/datca/mesudiye",
      "/yerlesim/mugla/bodrum/bitez",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Ada göre" }));
    expect(items()[0]).toHaveTextContent("Bitez");
    const row = items()[0]!.closest("li")!;
    fireEvent.mouseEnter(row);
    expect(lastMap().setFeatureState).toHaveBeenLastCalledWith(
      { source: "settlements", id: 2 },
      { hover: true },
    );
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
    fireEvent.click(screen.getByRole("button", { name: "Bitez: haritada göster" }));
    expect(popupNames()).toEqual(["Bitez"]);
  });

  it("shows long lists in pages", async () => {
    const many = Array.from({ length: 120 }, (_, id) => point({ id, slug: `y${id}` }));
    await renderView(NO_TILES, many);
    expect(within(screen.getByRole("tabpanel")).getAllByRole("listitem")).toHaveLength(50);
    fireEvent.click(screen.getByRole("button", { name: /50 yerleşim daha göster/ }));
    expect(within(screen.getByRole("tabpanel")).getAllByRole("listitem")).toHaveLength(100);
    act(() => void window.dispatchEvent(new Event("beforeprint")));
    expect(within(screen.getByRole("tabpanel")).getAllByRole("listitem")).toHaveLength(120);
    act(() => void window.dispatchEvent(new Event("afterprint")));
  });

  it("filters by a district chosen from the table", async () => {
    const map = await renderView();
    fireEvent.click(screen.getByRole("tab", { name: "İlçeler" }));
    fireEvent.click(screen.getByRole("button", { name: "Datça" }));
    expect(shownIds()).toEqual([1]);
    expect(JSON.stringify(map.filters.get("district-selected-line"))).toContain("datca");
    fireEvent.click(screen.getByRole("button", { name: "Datça" }));
    expect(shownIds()).toEqual([1, 2]);
  });

  it("turns map layers off and offers only layers that exist", async () => {
    const map = await renderView({ ...NO_TILES, vegetation: mapTiles().vegetation });
    fireEvent.click(screen.getByRole("tab", { name: "Süzgeç" }));
    expect(screen.queryByRole("checkbox", { name: "Dağlar ve ovalar" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Orman ve maki" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Ana yollar" }));
    expect(map.paint.get("vegetation.raster-opacity")).toBe(0);
    expect(map.paint.get("road-primary.line-opacity")).toBe(0);
  });

  it("says so when the browser cannot draw maps", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(fakeMaplibreModule, "Map").mockImplementationOnce(() => {
      throw new Error("WebGL yok");
    });
    render(<ProvinceMapView map={provinceMap()} urls={URLS} />);
    expect(await screen.findByText(/Harita bu tarayıcıda açılamadı/)).toBeInTheDocument();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
