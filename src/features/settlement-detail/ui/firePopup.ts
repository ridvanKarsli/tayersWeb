import { formatDate, formatDistance } from "@/shared/lib/format";

export interface FireSpot {
  readonly date: string;
  readonly distanceM: number;
  /** Aynı gün bu çevrede görülen nokta sayısı (bu nokta dahil). */
  readonly sameDay: number;
}

export function fireSpotLines({ date, distanceM, sameDay }: FireSpot): string[] {
  return [
    formatDate(date),
    `Yerleşime ${formatDistance(distanceM)}`,
    ...(sameDay > 1 ? [`Aynı gün çevrede ${sameDay} nokta görüldü`] : []),
  ];
}

/** Yangın noktasının penceresi; metinler `textContent` ile yazılır. */
export function firePopupContent(spot: FireSpot): HTMLElement {
  const element = (tag: string, text?: string): HTMLElement => {
    const node = document.createElement(tag);
    node.textContent = text ?? "";
    return node;
  };
  const root = element("div");
  root.className = "tayers-popup";
  const facts = element("ul");
  facts.append(...fireSpotLines(spot).map((line) => element("li", line)));
  const note = element(
    "p",
    "Orman, tarla ya da çöp ateşi olabilir. Büyük bir yangın birçok nokta olarak görünür.",
  );
  root.append(element("strong", "Uydunun gördüğü yangın"), facts, note);
  return root;
}
