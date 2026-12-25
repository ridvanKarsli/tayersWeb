import { access, exitRoute, settlementDetail, singleExitAccess } from "@/testing/fixtures";
import {
  commonBearing,
  doubtsAbout,
  firesByYear,
  hasCriticalPoints,
  hasRoughRoad,
  sharesRoad,
  sideBySide,
  wholePoints,
} from "./settlementDetail";

describe("commonBearing", () => {
  const bearings = (...values: (number | null)[]) =>
    commonBearing(values.map((bearingDeg) => exitRoute({ bearingDeg })));

  it("finds the middle of exits that leave on one side, across north too", () => {
    expect(bearings(245, 267)).toBe(256);
    expect(bearings(350, 20)).toBe(5);
    expect(bearings(10, 350, 20)).toBe(5);
  });

  it("answers nothing for spread, single or unknown exits", () => {
    expect([bearings(0, 180), bearings(0, 120, 240), bearings(90), bearings(90, null)]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
});

describe("sideBySide", () => {
  const along = (number: number, lat: number) =>
    exitRoute({
      number,
      geometry: {
        type: "LineString",
        coordinates: [
          [27, lat],
          [27.01, lat],
          [27.02, lat],
        ],
      },
    });

  it("pairs exits that run along the same road", () => {
    expect(sideBySide([along(1, 36), along(2, 36.0001), along(3, 36.01)])).toEqual([[1, 2]]);
  });
});

describe("wholePoints", () => {
  it("adds up to the shown score", () => {
    const parts = { exits: 28, exitForest: 10.44, capacity: 10, surroundings: 3.47, history: 1.7 };
    const whole = wholePoints(parts, 53);
    expect(whole.history).toBe(2);
    expect(Object.values(whole).reduce((a, b) => a + b)).toBe(53);
    expect(wholePoints({ ...parts, capacity: null }, 43).capacity).toBe(0);
  });
});

describe("firesByYear", () => {
  it("lists every year of the period and marks the cut ones", () => {
    const years = firesByYear(settlementDetail());
    expect(years).toHaveLength(11);
    expect(years[6]).toEqual({ year: 2022, points: 3, days: 2, partial: false });
    expect(years.filter(({ partial }) => partial).map(({ year }) => year)).toEqual([2016, 2026]);
    expect(firesByYear(settlementDetail({ fire: null }))).toEqual([]);
  });
});

describe("doubtsAbout", () => {
  const doubts = (value: ReturnType<typeof access>) =>
    doubtsAbout(settlementDetail({ access: value }));

  it("names the strongest reason to doubt the result", () => {
    expect(doubts(access())).toEqual([]);
    expect(doubts(access({ locationDoubt: true, roadsUnmapped: true }))).toEqual(["location"]);
    expect(doubts(access({ nodeDisjointExits: 0, exits: [] }))).toEqual(["no-road-data"]);
    expect(doubts(access({ exits: [exitRoute({ gapM: 527 })] }))).toEqual(["far-from-road"]);
    expect(doubts(access({ roadsUnmapped: true }))).toEqual(["roads-unmapped"]);
    expect(doubts(singleExitAccess({ criticalNodes: null }))).toEqual(["nearest-junction"]);
  });

  it("warns about a population matched by similarity", () => {
    const { settlement } = settlementDetail();
    const detail = settlementDetail({ settlement: { ...settlement, approximateMatch: true } });
    expect(doubtsAbout(detail)).toEqual(["approximate-population"]);
  });
});

it("recognises shared, rough and critical roads", () => {
  expect(sharesRoad(exitRoute({ sharedWith: [2], sharedLengthM: 80 }))).toBe(false);
  expect(sharesRoad(exitRoute({ sharedWith: [2], sharedLengthM: 800 }))).toBe(true);
  expect(hasRoughRoad(exitRoute({ trackRatio: 0.4 }))).toBe(true);
  expect([hasCriticalPoints(access()), hasCriticalPoints(singleExitAccess())]).toEqual([
    false,
    true,
  ]);
});
