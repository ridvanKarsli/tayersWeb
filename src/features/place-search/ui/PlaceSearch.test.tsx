import { act, fireEvent, render, screen } from "@testing-library/react";
import { err, ok, type Loaded } from "@/shared/lib/result";
import { stubApi } from "@/testing/fixtures";
import { searchPlaces } from "../application/searchPlaces";
import { placePath, type Place } from "../domain/place";
import { createHttpPlaceRepository } from "../infrastructure/httpPlaceRepository";
import { PlaceSearch } from "./PlaceSearch";

const village: Place = {
  kind: "SETTLEMENT",
  name: "Mesudiye",
  slug: "mesudiye",
  provinceName: "Muğla",
  provinceSlug: "mugla",
  districtName: "Datça",
  districtSlug: "datca",
  population: 991,
  riskClass: "Yüksek",
};
const district: Place = {
  ...village,
  kind: "DISTRICT",
  provinceName: "Ordu",
  provinceSlug: "ordu",
  districtName: "Mesudiye",
  districtSlug: "mesudiye",
  riskClass: null,
};
const province: Place = { ...district, kind: "PROVINCE", name: "Ordu", slug: "ordu" };

it("gives every kind of place its page", () => {
  expect([village, district, province].map(placePath)).toEqual([
    "/yerlesim/mugla/datca/mesudiye",
    "/harita/ordu?ilce=mesudiye",
    "/harita/ordu",
  ]);
});

it("asks the server only for searchable text", async () => {
  const repository = createHttpPlaceRepository(stubApi({ "/ara?q=mesudiye": [village] }), "/ara");
  await expect(searchPlaces(repository, " mesudiye ")).resolves.toEqual(ok([village]));
  await expect(searchPlaces(repository, "m")).resolves.toEqual(ok([]));
});

describe("PlaceSearch", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  async function type(answer: Loaded<readonly Place[]>, text = "mesudiye") {
    const search = vi.fn(() => Promise.resolve(answer));
    const onPick = vi.fn();
    render(<PlaceSearch size="large" search={search} onPick={onPick} />);
    const box = screen.getByRole("combobox");
    fireEvent.change(box, { target: { value: text } });
    await act(() => vi.advanceTimersByTimeAsync(200));
    return { box, search, onPick };
  }

  it("suggests places while typing and picks with the keyboard", async () => {
    const { box, onPick } = await type(ok([village, district]));
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "MesudiyeDatça, MuğlaYüksek risk",
      "MesudiyeOrdu ilçesi",
    ]);
    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent.keyDown(box, { key: "ArrowUp" });
    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(onPick).toHaveBeenCalledWith(district);
    expect(box).toHaveValue("");
  });

  it("picks by touch, closes with Escape and clears", async () => {
    const { box, onPick } = await type(ok([village]));
    fireEvent.keyDown(box, { key: "Escape" });
    expect(box).toHaveAttribute("aria-expanded", "false");
    fireEvent.change(box, { target: { value: "mesudi" } });
    const option = screen.getByRole("option");
    fireEvent.mouseDown(option);
    fireEvent.mouseEnter(option);
    fireEvent.click(option);
    expect(onPick).toHaveBeenCalledWith(village);
    fireEvent.change(box, { target: { value: "x" } });
    fireEvent.click(screen.getByRole("button", { name: "Aramayı temizle" }));
    expect(box).toHaveValue("");
  });

  it("tells a missing name apart from a broken search", async () => {
    await type(ok([]));
    expect(screen.getByRole("status")).toHaveTextContent("bulunamadı");
  });

  it("says when the search does not work", async () => {
    await type(err("unreachable"));
    expect(screen.getByRole("status")).toHaveTextContent("şu anda çalışmıyor");
  });
});
