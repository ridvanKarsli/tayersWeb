import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { NO_TILES } from "@/shared/map/layers";
import { fakeMaplibreModule, lastMap, openPopups, resetFakeMaplibre } from "@/testing/fakeMaplibre";
import {
  access,
  exitRoute,
  mapTiles,
  NO_FEATURES,
  point,
  riskRules,
  settlementDetail,
  singleExitAccess,
  stubApi,
} from "@/testing/fixtures";
import type { SettlementDetail } from "../domain/settlementDetail";
import { createHttpSettlementDetailRepository } from "../infrastructure/httpSettlementDetailRepository";
import { exitFeatures, surroundingFeatures } from "./detailLayers";
import { directionName, pageDescription, routeText, summaryLines, verdict } from "./detailText";
import { distanceM } from "@/shared/lib/distance";
import { exitEndImages, exitEnds, numberRanges } from "./exitEnds";
import { SettlementDetailView } from "./SettlementDetailView";

vi.mock("maplibre-gl", () => fakeMaplibreModule);
const rules = riskRules();
const lines = (overrides: Partial<SettlementDetail>) =>
  summaryLines(settlementDetail(overrides), rules).join(" ");

describe("texts", () => {
  it("sums up the exits in plain words", () => {
    expect(lines({})).toContain("2 bağımsız yol var; biri kapanırsa en az 1 yol kalır.");
    expect(lines({})).toContain("Hesaba giren yolların hepsi batı yönünde");
    expect(lines({})).toContain("366 hane için en az 3 yol gerekir; burada 2 var.");
    expect(lines({ access: singleExitAccess() })).toContain(
      "tek bağımsız yol var: 9,4 km, güneybatı yönünde, Yaka yakınında bitiyor.",
    );
    expect(lines({ access: singleExitAccess({ edgeDisjointExits: 2 }) })).toContain(
      "hepsi aynı kavşaktan geçiyor",
    );
    expect(lines({ access: access({ nodeDisjointExits: 0, exits: [] }) })).toContain("yol yok");
    expect(lines({ access: access({ nodeDisjointExits: null, exits: [] }) })).toContain(
      "sayılamadı",
    );
    expect(lines({ access: access({ covaDeficit: false }) })).toContain("sağlanıyor");
  });

  it("does not hide the gap before the mapped road starts", () => {
    const exits = [exitRoute({ lengthM: 15, gapM: 1800 })];
    expect(lines({ access: singleExitAccess({ exits }) })).toContain(
      "15 m (yerleşimden 1,8 km ötede başlıyor)",
    );
  });

  it("gives the reason when there is no score", () => {
    expect(lines({ status: "NO_FOREST_CONTACT" })).toContain("risk olmadığı anlamına gelmez");
    expect(lines({ status: "NOT_EVALUATED" })).toContain("puanı verilmez");
    expect(lines({ status: "NOT_COMPUTED" })).toContain("yeniden hesaplanıyor");
    expect(verdict(settlementDetail({ status: "NOT_COMPUTED" }))).toBe("Henüz hesaplanmadı");
  });

  it("names directions and routes", () => {
    expect([0, 44, 200, 350].map(directionName)).toEqual(["kuzey", "kuzeydoğu", "güney", "kuzey"]);
    expect(routeText(exitRoute({ passesBy: ["Sındı", "Yaka"] }))).toBe(
      "Sındı üzerinden, Yaka yakınına",
    );
    expect(routeText(exitRoute({ endsNear: null }))).toBeNull();
  });

  it("describes the page for shared links", () => {
    expect(pageDescription(settlementDetail())).toBe(
      "Mesudiye, Datça / Muğla: 2 bağımsız çıkış yolu var. Orman yangınında tahliye riski: yüksek (53/100).",
    );
    expect(pageDescription(settlementDetail({ access: null, status: "NOT_EVALUATED" }))).toContain(
      "sayılamadı",
    );
  });
});

describe("map data", () => {
  it("labels exits that end at the same place together", () => {
    const { features } = exitEnds([exitRoute(), exitRoute({ number: 3 })], 10);
    expect(features.map(({ properties }) => properties.name)).toEqual(["1, 3"]);
    const parts = { type: "MultiLineString" as const, coordinates: [[[1, 2]], [[3, 4]]] };
    expect(
      exitEnds([exitRoute({ geometry: parts })], 10).features[0]?.geometry.coordinates,
    ).toEqual([3, 4]);
    expect(exitFeatures([exitRoute()]).features[0]?.properties).toEqual({ number: 1 });
  });

  it("groups exit ends only while their marks would touch on screen", () => {
    const end = (number: number, lon: number) =>
      exitRoute({
        number,
        geometry: {
          type: "LineString",
          coordinates: [
            [27, 37],
            [lon, 37],
          ],
        },
      });
    const exits = [end(1, 28), end(2, 28.01), end(3, 28.02), end(4, 28.5)];
    const names = (zoom: number) =>
      exitEnds(exits, zoom).features.map(({ properties }) => properties.name);
    expect(names(9)).toEqual(["4", "1–3"]);
    expect(names(14)).toEqual(["1", "2", "3", "4"]);
    expect(numberRanges([1, 2, 4, 5, 6, 9])).toBe("1, 2, 4–6, 9");
  });

  it("draws a mark image for every exit color", () => {
    const { features } = exitEnds([exitRoute(), exitRoute({ number: 2 })], 1);
    const images = exitEndImages();
    expect(images.map(({ id }) => id)).toContain(features[0]?.properties.image);
    const [{ image }] = images as [(typeof images)[number]];
    const pixel = (index: number) => [...image.data.slice(index * 4, index * 4 + 4)];
    expect(pixel(0)[3]).toBe(0);
    expect(pixel((image.height / 2) * image.width + image.width / 2)).toEqual([255, 255, 255, 255]);
    expect(pixel((image.height / 2) * image.width + 3)).toEqual([31, 111, 178, 255]);
  });

  it("measures distances on the ground", () => {
    expect(distanceM([27, 36], [27, 37])).toBeCloseTo(111_195, -2);
  });
});

it("reads the settlement and its surroundings", async () => {
  const detail = settlementDetail();
  const neighbor = { settlement: point(), provinceSlug: "mugla", distanceM: 5 };
  const path = "/api/v1/settlements/mugla/datca/mesudiye";
  const repository = createHttpSettlementDetailRepository(
    stubApi({
      [path]: detail,
      [`${path}/surroundings`]: { settlements: [neighbor], roads: NO_FEATURES },
    }),
  );
  await expect(repository.load("mugla", "datca", "mesudiye")).resolves.toEqual({
    ok: true,
    value: detail,
  });
  const around = await repository.loadSurroundings("mugla", "datca", "mesudiye");
  expect(around.ok && surroundingFeatures(around.value).features).toHaveLength(1);
});

describe("SettlementDetailView", () => {
  beforeEach(resetFakeMaplibre);
  afterEach(() => vi.unstubAllGlobals());

  async function renderView(overrides: Partial<SettlementDetail> = {}, tiles = mapTiles()) {
    render(
      <SettlementDetailView
        detail={settlementDetail(overrides)}
        rules={rules}
        urls={{ land: "/l", surroundings: "/s" }}
        tiles={tiles}
      />,
    );
    await waitFor(() => expect(lastMap()).toBeDefined());
    const map = lastMap();
    act(() => map.fire("load"));
    return map;
  }

  it("leads with the result and shows where the score comes from", async () => {
    await renderView();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Mesudiye");
    expect(screen.getByText("Mahalle, 991 kişi, yaklaşık 366 hane")).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /Toplam 53/ })).toBeInTheDocument();
    expect(screen.getByText("61.")).toBeInTheDocument();
    expect(screen.getByText(/2 ayrı günde 3 sıcak nokta/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Sındı/ })).toHaveAttribute(
      "href",
      "/yerlesim/mugla/datca/sindi",
    );
    expect(screen.queryByText("Bu sonucu okurken")).not.toBeInTheDocument();
  });

  it("draws exits outwards and highlights the one chosen in the table", async () => {
    const frame = vi.fn(() => 1);
    vi.stubGlobal("requestAnimationFrame", frame);
    const map = await renderView();
    expect(map.getSource("land")?.data).toBe("/l");
    const step = (frame.mock.calls as unknown as [(now: number) => void][])[0]![0];
    act(() => step(performance.now() + 5000));
    expect(JSON.stringify(map.paint.get("exit-1.line-gradient"))).not.toContain("rgba(0, 0, 0, 0)");
    fireEvent.click(screen.getByRole("button", { name: "2. çıkış" }));
    expect(map.paint.get("exit-1.line-opacity")).toBeLessThan(0.5);
    expect(map.paint.get("exit-2.line-opacity")).toBe(1);
  });

  it("explains a fire spot when it is touched", async () => {
    const map = await renderView();
    act(() =>
      map.fire("click:fires", {
        features: [
          {
            geometry: { type: "Point", coordinates: [27.6, 36.7] },
            properties: { date: "2022-07-13" },
          },
        ],
      }),
    );
    expect(openPopups()[0]?.content).toHaveTextContent("Aynı gün çevrede 2 nokta görüldü");
    act(() => map.fire("mouseenter:fires"));
    expect(map.canvas.style.cursor).toBe("pointer");
    act(() => map.fire("mouseleave:fires"));
    expect(map.canvas.style.cursor).toBe("");

    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(screen.queryByText(/bir bölümü yüklenemedi/)).toBeNull();
    act(() => map.fire("error", { error: new Error("HTTP 502") }));
    expect(screen.getByText(/bir bölümü yüklenemedi/)).toBeInTheDocument();
    log.mockRestore();
  });

  it("explains critical points only when they are on the map", async () => {
    await renderView({ access: singleExitAccess() });
    expect(screen.getByText(/Kapanırsa köyü kesen/)).toBeInTheDocument();
    expect(screen.getByText(/kesen 1 kavşak var.*2,1 km güneybatı/)).toBeInTheDocument();
  });

  it("warns about doubtful data and shared road", async () => {
    const shared = { sharedWith: [2], sharedLengthM: 25_200 };
    await renderView(
      { access: access({ roadsUnmapped: true, exits: [exitRoute(shared)] }) },
      NO_TILES,
    );
    expect(screen.getByRole("complementary")).toHaveTextContent("eksik ya da kopuk");
    expect(screen.getByRole("cell", { name: "25,2 km, 2. çıkış ile" })).toBeInTheDocument();
  });

  it("says how much an unknown part could add", async () => {
    const { fire } = settlementDetail();
    const breakdown = { ...fire!.riskBreakdown!, capacity: null };
    await renderView({ fire: { ...fire!, riskBreakdown: breakdown } });
    expect(screen.getByText(/en çok 10 puan daha yüksek/)).toBeInTheDocument();
  });

  it("stays readable without results", async () => {
    await renderView({
      status: "NOT_COMPUTED",
      access: null,
      fire: null,
      nearbyFires: null,
      standing: null,
      nearby: [],
    });
    expect(screen.queryByText("Tahliye riski puanı")).not.toBeInTheDocument();
    expect(within(screen.getByRole("article")).queryByText(/Son hesap/)).not.toBeInTheDocument();
  });

  it("says that no fire was seen", async () => {
    await renderView({ nearbyFires: null });
    expect(screen.getByText(/yangın görmedi/)).toBeInTheDocument();
  });
});
