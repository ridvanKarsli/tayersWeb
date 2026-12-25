/**
 * Harita renkleri. Sayfanın CSS belirteçlerinden okunur (globals.css): açık ve koyu temada bütün
 * haritalar sayfayla aynı ton ailesindedir. Yedek değerler açık temanınkilerdir.
 */
const TOKENS = {
  sea: ["--map-sea", "#cadce4"],
  seaLabel: ["--map-sea-label", "#5f8495"],
  foreign: ["--map-foreign", "#e8ebe5"],
  neighbor: ["--map-neighbor", "#f0f3ee"],
  neighborLine: ["--map-neighbor-line", "#c6d0c9"],
  land: ["--map-land", "#fbfcfa"],
  border: ["--map-border", "#5d7a6e"],
  line: ["--map-line", "#97a69e"],
  provinceLine: ["--map-province-line", "#ffffff"],
  lineSelected: ["--map-line-selected", "#17483b"],
  road: ["--map-road", "#a08c76"],
  roadCasing: ["--map-road-casing", "#ffffff"],
  label: ["--map-label", "#24382f"],
  labelSoft: ["--map-label-soft", "#74857c"],
  halo: ["--map-halo", "#ffffff"],
  pointHollow: ["--map-point-hollow", "#ffffff"],
  pointStroke: ["--map-point-stroke", "#ffffff"],
  selectedStroke: ["--map-selected-stroke", "#11231e"],
} as const satisfies Record<string, readonly [token: string, fallback: string]>;

export type MapTheme = Readonly<Record<keyof typeof TOKENS, string>> & {
  /** Koyu temada resim karoları da karartılır. */
  readonly dark: boolean;
};

export function readMapTheme(element: HTMLElement): MapTheme {
  const style = getComputedStyle(element);
  const colors = Object.fromEntries(
    Object.entries(TOKENS).map(([name, [token, fallback]]) => [
      name,
      style.getPropertyValue(token).trim() || fallback,
    ]),
  ) as Record<keyof typeof TOKENS, string>;
  return { ...colors, dark: window.matchMedia?.("(prefers-color-scheme: dark)").matches === true };
}
