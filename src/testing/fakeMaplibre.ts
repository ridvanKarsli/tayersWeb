import { vi } from "vitest";

/**
 * Testler için en küçük MapLibre taklidi. jsdom'da WebGL yoktur; bileşenlerin haritaya hangi
 * kaynakları, katmanları ve olayları verdiği bu taklitle doğrulanır.
 */

type Handler = (event?: unknown) => void;

export class FakeSource {
  readonly setData = vi.fn((data: unknown) => {
    this.data = data;
  });
  constructor(public data: unknown) {}
}

class FakeMap {
  static instances: FakeMap[] = [];
  readonly sources = new Map<string, FakeSource>();
  readonly layers: { id: string }[] = [];
  readonly controls: unknown[] = [];
  readonly handlers = new Map<string, Handler[]>();
  readonly filters = new Map<string, unknown>();
  readonly canvas = { style: { cursor: "" }, focus: vi.fn() };
  /** Bir sonraki sorguda noktanın altında bulunan nesneler, katmana göre. */
  readonly rendered = new Map<string, unknown[]>();
  readonly fitBounds = vi.fn();
  readonly setMinZoom = vi.fn();
  readonly setMaxBounds = vi.fn();
  readonly getContainer = (): HTMLElement => this.options["container"] as HTMLElement;
  readonly easeTo = vi.fn();
  readonly remove = vi.fn();
  readonly resize = vi.fn();
  readonly getZoom = vi.fn(() => 8);
  readonly getCenter = (): [number, number] => [28, 37];
  readonly unproject = (at: unknown): unknown => at;
  readonly jumpTo = vi.fn();
  readonly redraw = vi.fn();
  readonly addImage = vi.fn();
  readonly setFeatureState = vi.fn();
  readonly paint = new Map<string, unknown>();
  readonly setPaintProperty = vi.fn((layer: string, name: string, value: unknown) => {
    this.paint.set(`${layer}.${name}`, value);
  });
  constructor(readonly options: Record<string, unknown>) {
    FakeMap.instances.push(this);
  }

  addControl(control: unknown): void {
    this.controls.push(control);
  }

  addSource(id: string, spec: { data?: unknown; url?: string; tiles?: string[] }): void {
    this.sources.set(id, new FakeSource(spec.data ?? spec.url ?? spec.tiles));
  }

  addLayer(layer: { id: string }): void {
    this.layers.push(layer);
  }

  getLayer(id: string): unknown {
    return this.layers.find((layer) => layer.id === id);
  }

  removeLayer(id: string): void {
    this.layers.splice(
      this.layers.findIndex((layer) => layer.id === id),
      1,
    );
  }

  removeSource(id: string): void {
    this.sources.delete(id);
  }

  setFilter(layer: string, filter: unknown): void {
    this.filters.set(layer, filter);
  }

  queryRenderedFeatures(_at: unknown, { layers }: { layers: string[] }): unknown[] {
    return layers.flatMap((layer) => this.rendered.get(layer) ?? []);
  }

  /** Test projeksiyonu: bir derece yüz piksel. */
  project([lon, lat]: [number, number]): { x: number; y: number } {
    return { x: lon * 100, y: lat * 100 };
  }

  getSource(id: string): FakeSource | undefined {
    return this.sources.get(id);
  }

  getCanvas() {
    return this.canvas;
  }

  on(event: string, layerOrHandler: string | Handler, handler?: Handler): this {
    const key = typeof layerOrHandler === "string" ? `${event}:${layerOrHandler}` : event;
    const fn = typeof layerOrHandler === "string" ? handler! : layerOrHandler;
    this.handlers.set(key, [...(this.handlers.get(key) ?? []), fn]);
    return this;
  }

  fire(key: string, event?: unknown): void {
    for (const fn of this.handlers.get(key) ?? []) {
      fn(event);
    }
  }
}

export class FakePopup {
  static instances: FakePopup[] = [];
  readonly handlers = new Map<string, Handler>();
  lngLat: unknown = null;
  content: HTMLElement | null = null;
  map: FakeMap | null = null;
  /** Gerçeğindeki gibi: açık pencere kapanınca `close` yayılır. */
  readonly remove = vi.fn(() => {
    if (this.map) {
      this.map = null;
      this.handlers.get("close")?.();
    }
    return this;
  });

  constructor(readonly options: unknown) {
    FakePopup.instances.push(this);
  }

  on(event: string, handler: Handler): this {
    this.handlers.set(event, handler);
    return this;
  }

  setLngLat(lngLat: unknown): this {
    this.lngLat = lngLat;
    return this;
  }

  setDOMContent(content: HTMLElement): this {
    this.content = content;
    return this;
  }

  addTo(map: FakeMap): this {
    if (this.map) {
      this.remove();
    }
    this.map = map;
    return this;
  }
}

class FakeControl {
  constructor(readonly options?: unknown) {}
}

export const fakeMaplibreModule = {
  setWorkerUrl: vi.fn(),
  getVersion: () => "test",
  Map: FakeMap,
  Popup: FakePopup,
  NavigationControl: FakeControl,
  ScaleControl: FakeControl,
  AttributionControl: FakeControl,
};

export function resetFakeMaplibre(): void {
  FakeMap.instances = [];
  FakePopup.instances = [];
}

/** Haritada açık duran pencereler. */
export function openPopups(): FakePopup[] {
  return FakePopup.instances.filter((popup) => popup.map !== null);
}

export function lastMap(): FakeMap {
  const map = FakeMap.instances.at(-1);
  if (!map) {
    throw new Error("Harita oluşturulmadı");
  }
  return map;
}
