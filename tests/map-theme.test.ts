/// <reference types="vite/client" />
import type { LayerSpecification } from "maplibre-gl";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Map as StreetMap } from "../src/components/Map";
import { ROUTE_COLORS } from "../src/lib/data";
import { STADTWIKI_GROUPS } from "../src/lib/street-links";
import { COLORS, getPlaceGroupColor } from "../src/lib/types";
import { getVillageBoundaryPaint, VILLAGE_BOUNDARY_LAYER_ID } from "../src/lib/village-boundary-layer";

type Props = Parameters<typeof StreetMap>[0];
type Listener = (event: { point?: number[]; features?: { properties: unknown }[]; preventDefault?: () => void }) => void;

const { hooks, FakeMap } = vi.hoisted(() => {
  const hooks = {
    refIndex: 0,
    effectIndex: 0,
    eventIndex: 0,
    refs: [] as { current: unknown }[],
    effects: [] as { dependencies: unknown[]; cleanup?: (() => void) | void }[],
    events: [] as { callback: (...args: unknown[]) => unknown }[],
    pending: [] as (() => void)[],
  };

  class FakeMap {
    static instances: FakeMap[] = [];
    sources = new globalThis.Map<string, { data: unknown; setData: ReturnType<typeof vi.fn> }>();
    layers = new globalThis.Map<string, LayerSpecification>();
    listeners = new globalThis.Map<string, Listener[]>();
    canvas = { style: { cursor: "" } };
    camera = { center: [13.8, 51.1], zoom: 15, bearing: 32, pitch: 45 };
    renderedFeatures: { properties: unknown }[] = [];
    options: { style: string };
    constructor(options: { style: string }) {
      this.options = options;
      FakeMap.instances.push(this);
    }
    on = vi.fn((event: string, layerOrListener: string | Listener, listener?: Listener) => {
      const key = typeof layerOrListener === "string" ? `${event}:${layerOrListener}` : event;
      const callback = typeof layerOrListener === "string" ? listener! : layerOrListener;
      this.listeners.set(key, [...(this.listeners.get(key) ?? []), callback]);
      return this;
    });
    emit(event: string, value: Parameters<Listener>[0] = {}) {
      for (const listener of this.listeners.get(event) ?? []) listener(value);
    }
    addControl = vi.fn();
    resize = vi.fn();
    remove = vi.fn(() => this.listeners.clear());
    getCanvas = () => this.canvas;
    getSource = (id: string) => this.sources.get(id);
    getLayer = (id: string) => this.layers.get(id);
    addSource = vi.fn((id: string, specification: { data: unknown }) => {
      if (this.sources.has(id)) throw new Error(`Duplicate source: ${id}`);
      const source = {
        data: specification.data,
        setData: vi.fn((data: unknown) => { source.data = data; }),
      };
      this.sources.set(id, source);
    });
    addLayer = vi.fn((layer: LayerSpecification) => {
      if (this.layers.has(layer.id)) throw new Error(`Duplicate layer: ${layer.id}`);
      this.layers.set(layer.id, structuredClone(layer));
    });
    setPaintProperty = vi.fn((id: string, property: string, value: unknown) => {
      const layer = this.layers.get(id);
      if (!layer) throw new Error(`Missing layer: ${id}`);
      Object.assign(layer.paint ??= {}, { [property]: value });
    });
    setLayoutProperty = vi.fn((id: string, property: string, value: unknown) => {
      const layer = this.layers.get(id);
      if (!layer) throw new Error(`Missing layer: ${id}`);
      Object.assign(layer.layout ??= {}, { [property]: value });
    });
    setStyle = vi.fn(() => {
      this.sources.clear();
      this.layers.clear();
    });
    queryRenderedFeatures = vi.fn(() => {
      if (!this.layers.has("streets-hitarea")) throw new Error("Missing hit area");
      return this.renderedFeatures;
    });
  }
  return { hooks, FakeMap };
});

vi.mock("react", () => ({
  useRef: (initial: unknown) => {
    const index = hooks.refIndex++;
    return hooks.refs[index] ??= { current: initial };
  },
  useEffectEvent: (callback: (...args: unknown[]) => unknown) => {
    const index = hooks.eventIndex++;
    const event = hooks.events[index] ??= { callback };
    event.callback = callback;
    return (...args: unknown[]) => event.callback(...args);
  },
  useEffect: (setup: () => (() => void) | void, dependencies: unknown[]) => {
    const index = hooks.effectIndex++;
    const previous = hooks.effects[index];
    if (previous && dependencies.every((value, i) => Object.is(value, previous.dependencies[i]))) return;
    hooks.pending.push(() => {
      previous?.cleanup?.();
      hooks.effects[index] = { dependencies, cleanup: setup() };
    });
  },
}));

// The app's Babel plugin normally obtains this cache from a React renderer.
vi.mock("react/compiler-runtime", () => ({
  c: (size: number) => Array(size).fill(Symbol.for("react.memo_cache_sentinel")),
}));
vi.mock("maplibre-gl", () => ({
  default: { Map: FakeMap, NavigationControl: class {} },
}));

function render(props: Props) {
  hooks.refIndex = hooks.effectIndex = hooks.eventIndex = 0;
  StreetMap(props);
  hooks.refs[0].current = {};
  hooks.pending.splice(0).forEach((commit) => commit());
  return FakeMap.instances.at(-1)!;
}

function streetData(id: string, villageName: string): Props["data"] {
  return {
    type: "FeatureCollection",
    features: [{
      type: "Feature",
      geometry: { type: "LineString", coordinates: [[13.7, 51], [13.8, 51.1]] },
      properties: { strIdent: id, villageName } as Props["data"]["features"][number]["properties"],
    }],
  };
}

function props(overrides: Partial<Props> = {}): Props {
  return {
    theme: "light",
    data: streetData("first", "Gorbitz"),
    selectedStreetId: "first",
    onStreetClick: vi.fn(),
    viewMode: "gender",
    placeGroups: ["Deutschland"],
    natureGroups: ["Tiere"],
    themeGroups: ["Berge & Felsen"],
    ...overrides,
  };
}

function expectOverlays(map: InstanceType<typeof FakeMap>, current: Props) {
  expect([...map.sources.keys()]).toEqual(["village-boundaries", "streets"]);
  expect([...map.layers.keys()]).toEqual([
    VILLAGE_BOUNDARY_LAYER_ID, "streets-highlight", "streets-line", "streets-hitarea",
  ]);
  expect(map.sources.get("streets")?.data).toBe(current.data);
  expect(map.layers.get("streets-highlight")?.paint).toMatchObject({
    "line-color": COLORS.highlight,
    "line-opacity": ["case", ["==", ["get", "strIdent"], current.selectedStreetId ?? ""], 1, 0],
  });
  expect(map.layers.get(VILLAGE_BOUNDARY_LAYER_ID)?.layout).toMatchObject({
    visibility: current.viewMode === "villages" ? "visible" : "none",
  });
  const village = current.data.features.find((feature) => feature.properties.strIdent === current.selectedStreetId)?.properties.villageName ?? null;
  expect(map.layers.get(VILLAGE_BOUNDARY_LAYER_ID)?.paint).toEqual(getVillageBoundaryPaint(village));
}

beforeEach(() => {
  hooks.refs = [];
  hooks.effects = [];
  hooks.events = [];
  hooks.pending = [];
  FakeMap.instances = [];
});
afterEach(() => {
  hooks.effects.forEach((effect) => effect.cleanup?.());
});

describe("map theme lifecycle", () => {
  test("colors unclassified streets by Stadtwiki result", () => {
    const map = render(props({ viewMode: "unclassified" }));
    map.emit("style.load");
    const palette = Object.entries(STADTWIKI_GROUPS).flatMap(([group, { color }]) => [group, color]);
    expect(map.layers.get("streets-line")?.paint).toMatchObject({
      "line-color": ["match", ["get", "stadtwikiGroup"], ...palette, COLORS.neutral],
    });
    expect(new Set(Object.values(STADTWIKI_GROUPS).map(({ color }) => color)).size).toBe(3);
  });

  test("colors Verkehrswege by the same route palette as the legend", () => {
    const map = render(props({ viewMode: "routes" }));
    map.emit("style.load");
    expect(map.layers.get("streets-line")?.paint).toMatchObject({
      "line-color": ["match", ["get", "routeCode"], ...Object.entries(ROUTE_COLORS).flat(), COLORS.neutral],
    });
    expect(new Set(Object.values(ROUTE_COLORS)).size).toBe(Object.keys(ROUTE_COLORS).length);
  });
  test.each(["light", "dark"] as const)("starts with the %s basemap and latest state after delayed initial load", (theme) => {
    let current = props({ theme });
    const map = render(current);
    expect(map.options.style).toBe(`https://tiles.openfreemap.org/styles/${theme === "light" ? "positron" : "dark"}`);
    expect(map.layers.size).toBe(0);
    current = { ...current, data: streetData("latest", "Omsewitz"), selectedStreetId: "latest", viewMode: "villages" };
    render(current);
    map.emit("style.load");
    expectOverlays(map, current);
    expect(map.layers.get("streets-line")?.paint).toMatchObject({ "line-color": ["literal", getPlaceGroupColor("Alte Dorfkerne")] });
    expect(map.setStyle).not.toHaveBeenCalled();
  });

  test("restores unchanged data on each style replacement without recreating the map or moving its camera", () => {
    let current = props();
    const map = render(current);
    map.emit("style.load");
    const camera = structuredClone(map.camera);
    const listeners = map.on.mock.calls.length;
    for (const theme of ["dark", "light", "dark"] as const) {
      current = { ...current, theme };
      map.canvas.style.cursor = "pointer";
      render(current);
      expect(map.setStyle).toHaveBeenLastCalledWith(`https://tiles.openfreemap.org/styles/${theme === "light" ? "positron" : "dark"}`, { diff: false });
      expect(map.layers.size).toBe(0);
      expect(map.canvas.style.cursor).toBe("");
      map.emit("style.load");
      expectOverlays(map, current);
      expect(map.layers.get("streets-line")?.paint).toMatchObject({
        "line-color": ["case", ["==", ["get", "isFemale"], true], COLORS.female, ["==", ["get", "isFemale"], false], COLORS.male, COLORS.neutral],
      });
    }
    expect(FakeMap.instances).toHaveLength(1);
    expect(map.camera).toEqual(camera);
    expect(map.on).toHaveBeenCalledTimes(listeners);
    map.emit("style.load");
    expect(map.addSource).toHaveBeenCalledTimes(8);
    expect(map.addLayer).toHaveBeenCalledTimes(16);
    expectOverlays(map, current);
  });

  test("uses only latest filters, data, and selection through rapid theme changes before and after initial load", () => {
    let current = props();
    const map = render(current);
    current = { ...current, theme: "dark", viewMode: "villages" };
    render(current);
    current = { ...current, theme: "light", data: streetData("second", "Omsewitz"), selectedStreetId: "second" };
    render(current);
    map.emit("style.load");
    expectOverlays(map, current);

    current = { ...current, theme: "dark", viewMode: "germany", placeGroups: ["Sachsen"] };
    render(current);
    current = { ...current, theme: "light", viewMode: "nature", natureGroups: ["Pflanzen"] };
    render(current);
    current = { ...current, data: streetData("third", "Pestitz"), selectedStreetId: null, natureGroups: ["Tiere", "Pflanzen"] };
    render(current);
    map.emit("style.load");
    expectOverlays(map, current);
    expect(map.layers.get("streets-line")?.paint).toMatchObject({
      "line-color": ["match", ["get", "natureGroup"], "Tiere", getPlaceGroupColor("Tiere"), "Pflanzen", getPlaceGroupColor("Pflanzen"), COLORS.neutral],
    });
    current = { ...current, selectedStreetId: "third", viewMode: "germany", placeGroups: ["Sachsen", "Bayern"] };
    render(current);
    expectOverlays(map, current);
    expect(map.layers.get("streets-line")?.paint).toMatchObject({
      "line-color": ["match", ["get", "placeGroup"], "Sachsen", getPlaceGroupColor("Sachsen"), "Bayern", getPlaceGroupColor("Bayern"), COLORS.neutral],
    });
    expect(map.setStyle).toHaveBeenCalledTimes(4);
  });

  test("restores overlays after an effect remount and ignores stale style events", () => {
    const current = props();
    const oldMap = render(current);
    oldMap.emit("style.load");
    const lateLoad = oldMap.listeners.get("style.load")![0];
    hooks.effects.forEach((effect) => effect.cleanup?.());
    hooks.effects = [];
    const newMap = render(current);
    expect(newMap).not.toBe(oldMap);
    lateLoad({});
    expect(newMap.layers.size).toBe(0);
    newMap.emit("style.load");
    expectOverlays(newMap, current);
    expect(oldMap.remove).toHaveBeenCalledOnce();
  });

  test("guards clicks while layers are absent, keeps callbacks fresh, and cleans up", () => {
    let current = props();
    const map = render(current);
    map.emit("click", { point: [1, 2] });
    expect(map.queryRenderedFeatures).not.toHaveBeenCalled();
    expect(current.onStreetClick).not.toHaveBeenCalled();
    map.emit("style.load");
    current = { ...current, theme: "dark", onStreetClick: vi.fn() };
    render(current);
    map.emit("click", { point: [1, 2] });
    expect(map.queryRenderedFeatures).not.toHaveBeenCalled();
    map.emit("style.load");
    const properties = current.data.features[0].properties;
    map.renderedFeatures = [{ properties }];
    const preventDefault = vi.fn();
    map.emit("click:streets-hitarea", { features: [{ properties }], preventDefault });
    map.emit("click", { point: [1, 2] });
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(current.onStreetClick).toHaveBeenCalledExactlyOnceWith(properties);
    map.renderedFeatures = [];
    map.emit("click", { point: [1, 2] });
    expect(current.onStreetClick).toHaveBeenLastCalledWith(null);
    hooks.effects.forEach((effect) => effect.cleanup?.());
    hooks.effects = [];
    expect(map.remove).toHaveBeenCalledOnce();
    expect(map.listeners.size).toBe(0);
  });
});
