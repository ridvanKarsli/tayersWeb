import type { IControl } from "maplibre-gl";

/** Haritayı açılıştaki görünüme döndüren düğme. */
export class ResetControl implements IControl {
  private element: HTMLElement | undefined;

  constructor(private readonly reset: () => void) {}

  onAdd(): HTMLElement {
    const group = document.createElement("div");
    group.className = "maplibregl-ctrl maplibregl-ctrl-group";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tayers-reset";
    button.title = "Haritayı başa al";
    button.setAttribute("aria-label", "Haritayı başa al");
    button.addEventListener("click", this.reset);
    group.append(button);
    this.element = group;
    return group;
  }

  onRemove(): void {
    this.element?.remove();
  }
}
