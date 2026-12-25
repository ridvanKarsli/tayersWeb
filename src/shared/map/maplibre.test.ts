import { fakeMaplibreModule } from "@/testing/fakeMaplibre";
import { followContainerSize, loadMaplibre, MAPLIBRE_WORKER_URL, redrawForPrint } from "./maplibre";

vi.mock("maplibre-gl", () => fakeMaplibreModule);

describe("loadMaplibre", () => {
  it("points the library at the self-hosted worker once", async () => {
    const first = await loadMaplibre();
    const second = await loadMaplibre();
    expect(second).toBe(first);
    expect(fakeMaplibreModule.setWorkerUrl).toHaveBeenCalledTimes(1);
    expect(fakeMaplibreModule.setWorkerUrl).toHaveBeenCalledWith(`${MAPLIBRE_WORKER_URL}?v=test`);
  });
});

describe("followContainerSize", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("resizes the map when the container changes and stops on cleanup", () => {
    let notify = (): void => undefined;
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          notify = callback;
        }
        observe = vi.fn();
        disconnect = disconnect;
      },
    );
    const map = { resize: vi.fn() };
    const stop = followContainerSize(document.createElement("div"), map);
    notify();
    expect(map.resize).toHaveBeenCalledTimes(1);
    stop();
    expect(disconnect).toHaveBeenCalled();
  });

  it("does nothing where ResizeObserver is missing", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    expect(() =>
      followContainerSize(document.createElement("div"), { resize: vi.fn() })(),
    ).not.toThrow();
  });
});

describe("redrawForPrint", () => {
  it("draws the uncovered part at paper size and returns to the screen view", () => {
    const container = document.createElement("div");
    container.getBoundingClientRect = () => ({ width: 1400, height: 670 }) as DOMRect;
    const jumpTo = vi.fn();
    const map = {
      getCenter: () => "center",
      getZoom: () => 8,
      unproject: (at: unknown) => at,
      resize: vi.fn(),
      redraw: vi.fn(),
      jumpTo,
    } as unknown as Parameters<typeof redrawForPrint>[1];
    const stop = redrawForPrint(container, map, {
      covered: () => ({ top: 0, right: 0, bottom: 0, left: 700 }),
    });
    window.dispatchEvent(new Event("beforeprint"));
    expect(container.style.width).toBe("700px");
    expect(jumpTo).toHaveBeenLastCalledWith({
      center: [1050, 335],
      zoom: expect.closeTo(6.94, 2) as number,
    });
    window.dispatchEvent(new Event("afterprint"));
    expect(container.style.width).toBe("");
    expect(jumpTo).toHaveBeenLastCalledWith({ center: "center", zoom: 8 });
    stop();
    window.dispatchEvent(new Event("beforeprint"));
    expect(jumpTo).toHaveBeenCalledTimes(2);

    const uncovered = { covered: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) };
    const stopSecond = redrawForPrint(container, map, uncovered);
    container.getBoundingClientRect = () => ({ width: 1100, height: 670 }) as DOMRect;
    window.dispatchEvent(new Event("beforeprint"));
    expect(container.style.width).toBe("550px");
    stopSecond();
  });
});
