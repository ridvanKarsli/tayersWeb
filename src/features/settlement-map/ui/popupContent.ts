import {
  KIND_LABELS,
  RISK_COLORS,
  RISK_TEXT_COLORS,
  displayScore,
} from "@/shared/assessment/assessment";
import {
  describeExits,
  describeRisk,
  riskGroupOf,
  settlementPath,
  type SettlementPoint,
} from "@/shared/assessment/settlement";
import { describePopulation } from "./mapText";

/**
 * Harita pencerelerinin içeriği. Metinler `textContent` ile yazılır: yer adları HTML olarak
 * yorumlanmaz.
 */
export function popupContent(point: SettlementPoint, provinceSlug: string): HTMLElement {
  const root = element("div", "tayers-popup");
  const head = element("div", "tayers-popup-head");
  const names = element("div");
  names.append(
    element("strong", undefined, point.name),
    element(
      "span",
      undefined,
      `${point.districtName}, ${KIND_LABELS[point.kind].toLocaleLowerCase("tr-TR")}`,
    ),
  );
  head.append(names, scoreBadge(point));
  const facts = element("ul");
  for (const text of [
    describeRisk(point),
    describeExits(point.nodeDisjointExits),
    describePopulation(point),
  ]) {
    facts.append(element("li", undefined, text));
  }
  root.append(head, facts, link(settlementPath(provinceSlug, point), "Ayrıntıları gör"));
  return root;
}

/** Üzerine gelinen noktanın ipucu. */
export function hintContent(point: SettlementPoint): HTMLElement {
  const root = element("div", "tayers-hint");
  root.append(
    element("strong", undefined, point.name),
    element("span", undefined, describeRisk(point)),
  );
  return root;
}

/** Komşu ile dokununca açılan pencere. */
export function neighborContent(name: string, slug: string): HTMLElement {
  const root = element("div", "tayers-popup");
  root.append(
    element("strong", undefined, name),
    link(`/harita/${encodeURIComponent(slug)}`, `${name} haritasını aç`),
  );
  return root;
}

function scoreBadge(point: SettlementPoint): HTMLElement {
  const group = riskGroupOf(point);
  const score = point.riskScore === null ? "–" : String(displayScore(point.riskScore));
  const badge = element("span", "tayers-popup-score", score);
  badge.style.background = RISK_COLORS[group];
  badge.style.color = RISK_TEXT_COLORS[group];
  badge.setAttribute("aria-hidden", "true");
  return badge;
}

function link(href: string, text: string): HTMLElement {
  const node = element("a", "tayers-popup-link", text);
  node.setAttribute("href", href);
  return node;
}

function element(tag: string, className?: string, text?: string): HTMLElement {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}
