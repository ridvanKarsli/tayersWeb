import { formatDate } from "@/shared/lib/format";
import { mapAttribution } from "./attribution";
import { baseStyle } from "./baseStyle";
import { readMapTheme } from "./theme";

describe("baseStyle", () => {
  it("loads nothing from outside the site", () => {
    const style = baseStyle(readMapTheme(document.body));
    expect(style.glyphs).toBeUndefined();
    expect(style.sprite).toBeUndefined();
    expect(JSON.stringify(style)).not.toMatch(/https?:/);
  });
});

describe("mapAttribution", () => {
  it("names the site, the calculation day and the map data", () => {
    const day = new Date("2026-11-05T09:00:00Z");
    expect(mapAttribution(day)[0]).toBe(`TAYERS, ${formatDate(day)}`);
    expect(mapAttribution(null)[0]).toBe("TAYERS");
    expect(mapAttribution(null)[1]).toContain("© OpenStreetMap");
  });
});
