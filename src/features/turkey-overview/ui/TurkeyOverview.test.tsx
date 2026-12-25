import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { fakeMaplibreModule, lastMap, resetFakeMaplibre } from "@/testing/fakeMaplibre";
import { provinceOverview, square, stubApi } from "@/testing/fixtures";
import {
  formatShare,
  metricValue,
  nationalTotals,
  noForestContactCount,
  rankProvinces,
  shareStep,
  stepLabel,
} from "../domain/overview";
import { createHttpOverviewRepository } from "../infrastructure/httpOverviewRepository";
import { boundaryFeatures } from "./overviewLayers";
import { ProvinceIndex } from "./ProvinceIndex";
import { TurkeyOverview } from "./TurkeyOverview";

vi.mock("maplibre-gl", () => fakeMaplibreModule);
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const mugla = provinceOverview();
const agri = provinceOverview({
  name: "Ağrı",
  slug: "agri",
  singleExit: 40,
  risk: { low: 5, medium: 2, high: 1, veryHigh: 0 },
});
const provinces = [agri, mugla];

describe("overview rules", () => {
  it("measures shares against every village of the province", () => {
    expect(metricValue(mugla, "risk")).toBe(0.24);
    expect(metricValue(mugla, "single-exit")).toBe(0.12);
    expect(metricValue(provinceOverview({ settlementCount: 0 }), "risk")).toBeNull();
    expect(noForestContactCount(mugla)).toBe(24);
  });

  it("puts a share on its colour step and names the step", () => {
    expect([null, 0, 0.05, 0.299, 0.3].map(shareStep)).toEqual([null, 0, 1, 3, 4]);
    expect([0, 2, 4].map(stepLabel)).toEqual(["%5 altı", "%10 – %20", "%30 ve üstü"]);
  });

  it("does not write a small share as zero", () => {
    expect([0, 0.004, 0.098, null].map(formatShare)).toEqual(["%0", "%1'den az", "%9", "—"]);
  });

  it("ranks provinces and adds up the country", () => {
    expect(rankProvinces(provinces, "risk")[0]).toBe(mugla);
    expect(rankProvinces(provinces, "single-exit")[0]).toBe(agri);
    expect(nationalTotals(provinces)).toMatchObject({ settlements: 200, highRisk: 25 });
  });
});

it("reads counts and boundaries separately", async () => {
  const boundary = square(28, 37);
  const api = stubApi({ "/api/v1/provinces/overview": [{ ...mugla, boundary }] });
  const repository = createHttpOverviewRepository(api);
  await expect(repository.loadOverview()).resolves.toEqual({ ok: true, value: [mugla] });
  const loaded = await repository.loadBoundaries();
  expect(loaded).toEqual({ ok: true, value: [{ slug: "mugla", boundary }] });
  expect(loaded.ok && boundaryFeatures(loaded.value).features[0]?.properties.slug).toBe("mugla");
});

describe("TurkeyOverview", () => {
  beforeEach(() => {
    resetFakeMaplibre();
    push.mockClear();
  });
  afterEach(() => vi.unstubAllGlobals());

  async function renderOverview() {
    render(
      <TurkeyOverview
        provinces={provinces}
        boundariesUrl="/iller"
        calculatedAt={null}
        search={<input aria-label="ara" />}
      />,
    );
    await waitFor(() => expect(lastMap()).toBeDefined());
    act(() => lastMap().fire("load"));
    return lastMap();
  }
  const over = (slug: string) => ({ features: [{ properties: { slug } }] });

  it("paints provinces by the chosen measure", async () => {
    const map = await renderOverview();
    const feature = { source: "provinces", id: "mugla" };
    expect(map.setFeatureState).toHaveBeenCalledWith(feature, { step: 3 });
    fireEvent.click(screen.getByRole("button", { name: "Tek çıkışlılar" }));
    expect(map.setFeatureState).toHaveBeenCalledWith(feature, { step: 2 });
    act(() => map.fire("resize"));
    expect(map.fitBounds).toHaveBeenCalledTimes(2);
  });

  it("shows the province under the mouse and opens it on click", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const map = await renderOverview();
    act(() => map.fire("mousemove:province-fill", over("mugla")));
    expect(screen.getByRole("link", { name: "Muğla haritasını aç" })).toBeInTheDocument();
    act(() => map.fire("mouseleave:province-fill"));
    expect(screen.queryByRole("link", { name: /haritasını aç/ })).not.toBeInTheDocument();
    act(() => map.fire("click:province-fill", over("agri")));
    expect(push).toHaveBeenCalledWith("/harita/agri");
  });

  it("does not jump away when a small province is touched", async () => {
    const map = await renderOverview();
    act(() => map.fire("click:province-fill", over("mugla")));
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Muğla haritasını aç" })).toBeInTheDocument();
  });
});

it("orders the province index by risk, single exits or name", () => {
  render(<ProvinceIndex provinces={provinces} />);
  const first = () => screen.getAllByRole("link")[0];
  expect(first()).toHaveAccessibleName(/Muğla.*%24.*100 köy ve mahalle.*%12/);
  fireEvent.click(screen.getByRole("button", { name: "Tek çıkışa göre" }));
  expect(first()).toHaveTextContent("%40");
  fireEvent.click(screen.getByRole("button", { name: "Ada göre" }));
  expect(first()).toHaveTextContent("Ağrı");
  expect(
    within(screen.getByRole("list", { name: /Çubukların/ })).getAllByRole("listitem"),
  ).toHaveLength(6);
});
