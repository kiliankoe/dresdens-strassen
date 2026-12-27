import { afterEach, describe, expect, test, vi } from "vitest";
import {
  CATEGORY_LABELS,
  ERA_LABELS,
  type FilterState,
  type ViewMode,
} from "../src/lib/types";
import {
  getActiveFilters,
  getUrlForSelection,
  getUrlSelectionSnapshot,
  readUrlSelection,
  subscribeToUrlSelection,
  toggleViewMode,
  updateUrlSelection,
  type UrlSelection,
} from "../src/lib/url-selection";

const BASE_URL = "https://example.com/maps/dresden";
const MODES: ViewMode[] = [
  "gender", "era", "germany", "foreign", "nature", "landmarks", "history",
  "villages", "routes", "unclassified", "all",
];

function selection(
  filters: Partial<FilterState> = {},
  streetId: string | null = null,
): UrlSelection {
  return {
    filters: {
      showAllStreets: false,
      viewMode: "gender",
      genderFilter: "all",
      categoryFilters: [],
      eraFilter: "all",
      placeFilters: [],
      natureFilters: [],
      themeFilters: [],
      routeFilters: [],
      stadtwikiFilters: [],
      ...filters,
    },
    streetId,
  };
}

function fakeWindow(href = BASE_URL, state: unknown = null) {
  const location = new URL(href);
  function setState(
    data: unknown,
    _unused: string,
    url?: string | URL | null,
  ): void {
    if (url != null) location.href = new URL(url, location.href).href;
    history.state = data;
  }
  const history = {
    state,
    pushState: vi.fn(setState),
    replaceState: vi.fn(setState),
  };
  const target = Object.assign(new EventTarget(), { location, history });
  vi.stubGlobal("window", target);
  return target;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("URL selection codec", () => {
  test.each(MODES.filter((mode) => mode !== "all"))("deselects %s and clears its filters", (mode) => {
    const active = selection({ viewMode: mode, categoryFilters: ["musiker"], routeFilters: ["BAB"] }).filters;
    const reset = toggleViewMode(active, mode);
    expect(reset).toEqual(selection({ viewMode: "all" }).filters);
    expect(toggleViewMode(reset, mode)).toEqual(selection({ viewMode: mode }).filters);
  });
  test.each(["", "?", "?unrelated=value"])("restores defaults from %j", (search) => {
    expect(readUrlSelection(search)).toEqual(selection());
  });

  test("returns fresh default arrays on each read", () => {
    const first = readUrlSelection("");
    first.filters.categoryFilters.push("adel");
    first.filters.placeFilters.push("Dresden");
    first.filters.natureFilters.push("Vögel");
    expect(readUrlSelection("")).toEqual(selection());
  });

  test.each(MODES)("roundtrips every filter, including inactive ones, in %s mode", (viewMode) => {
    const value = selection({
      viewMode,
      showAllStreets: true,
      genderFilter: "female",
      categoryFilters: ["kuenstler", "wissenschaftler", "andere"],
      eraFilter: "preUnification",
      placeFilters: ["Sachsen-Anhalt", "Łódź & Österreich + Česko / 50%? #=", "東京"],
      natureFilters: ["Bäume & Sträucher", "Vögel (groß/klein) + 100%", "🌲"],
      themeFilters: ["Berge & Felsen", "Mythen, Sagen & Werke", "⛰️"],
      routeFilters: ["ÖRW", "Straba-Gleis"],
      stadtwikiFilters: ["found", "missing"],
    }, "00008");
    const url = new URL(getUrlForSelection(BASE_URL, value));

    expect(readUrlSelection(url.search)).toEqual(value);
    expect(url.searchParams.get("view")).toBe(viewMode === "gender" ? null : viewMode);
    expect(getUrlForSelection(url.href, value)).toBe(url.href);
  });

  test.each(MODES)("only applies filters exposed by the %s view", (viewMode) => {
    const filters = selection({
      viewMode,
      genderFilter: "female",
      eraFilter: "gdr",
      categoryFilters: ["musiker"],
      placeFilters: ["Sachsen"],
      natureFilters: ["Vögel"],
      themeFilters: ["Bergbau"],
      routeFilters: ["ÖRW"],
      stadtwikiFilters: ["missing"],
      showAllStreets: true,
    }).filters;
    const before = structuredClone(filters);
    const active = getActiveFilters(filters);
    const personView = viewMode === "gender" || viewMode === "era";
    const placeView = viewMode === "germany" || viewMode === "foreign";
    expect(active).toEqual({
      viewMode,
      genderFilter: viewMode === "gender" ? "female" : "all",
      eraFilter: viewMode === "era" ? "gdr" : "all",
      categoryFilters: personView ? ["musiker"] : [],
      placeFilters: placeView ? ["Sachsen"] : [],
      natureFilters: viewMode === "nature" ? ["Vögel"] : [],
      themeFilters:
        viewMode === "landmarks" || viewMode === "history" ? ["Bergbau"] : [],
      routeFilters: viewMode === "routes" ? ["ÖRW"] : [],
      stadtwikiFilters: viewMode === "unclassified" ? ["missing"] : [],
      showAllStreets: personView || placeView,
    });
    expect(filters).toEqual(before);
  });

  test.each(Object.keys(CATEGORY_LABELS))("accepts category %s", (category) => {
    expect(readUrlSelection(`?category=${category}`).filters.categoryFilters).toEqual([category]);
  });

  test.each(Object.keys(ERA_LABELS))("roundtrips era %s", (era) => {
    const value = readUrlSelection(`?era=${era}`);
    expect(value.filters.eraFilter).toBe(era);
    expect(readUrlSelection(new URL(getUrlForSelection(BASE_URL, value)).search)).toEqual(value);
  });

  test.each(["female", "male"])("roundtrips gender %s", (gender) => {
    const value = readUrlSelection(`?gender=${gender}`);
    expect(value.filters.genderFilter).toBe(gender);
    expect(readUrlSelection(new URL(getUrlForSelection(BASE_URL, value)).search)).toEqual(value);
  });

  test.each(["invalid", "constructor", "toString", "__proto__", "hasOwnProperty", "", "GENDER"])(
    "ignores invalid and inherited enum value %j",
    (value) => {
      const params = new URLSearchParams({ view: value, gender: value, era: value, category: value });
      expect(readUrlSelection(params.toString())).toEqual(selection());
    },
  );

  test("deduplicates valid categories and trimmed text while preserving order", () => {
    const params = new URLSearchParams([
      ["category", "musiker"], ["category", "invalid"], ["category", "adel"],
      ["category", "musiker"], ["category", "constructor"],
      ["place", "  Österreich  "], ["place", ""], ["place", "\t\n"],
      ["place", "Sachsen"], ["place", "Österreich"],
      ["nature", " Vögel "], ["nature", "Bäume & Sträucher"],
      ["nature", "Vögel"], ["nature", "  "],
    ]);
    const expected = selection({
      categoryFilters: ["musiker", "adel"],
      placeFilters: ["Österreich", "Sachsen"],
      natureFilters: ["Vögel", "Bäume & Sträucher"],
    });
    expect(readUrlSelection(params.toString())).toEqual(expected);

    const value = selection({
      categoryFilters: ["musiker", "adel", "musiker"],
      placeFilters: ["  Österreich  ", "", "Sachsen", "Österreich"],
      natureFilters: [" Vögel ", "Bäume & Sträucher", "Vögel", "  "],
    });
    const url = new URL(getUrlForSelection(BASE_URL, value));
    expect(readUrlSelection(url.search)).toEqual(expected);
    expect(url.searchParams.getAll("category")).toEqual(expected.filters.categoryFilters);
    expect(url.searchParams.getAll("place")).toEqual(expected.filters.placeFilters);
    expect(url.searchParams.getAll("nature")).toEqual(expected.filters.natureFilters);
  });

  test.each(["00000", "00008", "09289", "99999"])("preserves stable street ID %s without dataset lookup", (streetId) => {
    const value = selection({}, streetId);
    expect(readUrlSelection(`?street=${streetId}`)).toEqual(value);
    expect(new URL(getUrlForSelection(BASE_URL, value)).searchParams.get("street")).toBe(streetId);
  });

  test.each(["", "8", "000008", "-0008", "0008a", "１２３４５", " 00008", "00008\n"])(
    "ignores malformed street ID %j on read and write",
    (streetId) => {
      expect(readUrlSelection(new URLSearchParams({ street: streetId }).toString())).toEqual(selection());
      expect(getUrlForSelection(BASE_URL, selection({}, streetId))).toBe(BASE_URL);
    },
  );

  test.each(["", "0", "true", "yes", "01", "2"])("only treats all=1 as true, not %j", (value) => {
    expect(readUrlSelection(new URLSearchParams({ all: value }).toString()).filters.showAllStreets).toBe(false);
  });

  test("uses the first occurrence of scalar parameters", () => {
    expect(readUrlSelection("?view=era&view=nature&street=00008&street=09289&gender=male&gender=female&era=gdr&era=unknown&all=1&all=0"))
      .toEqual(selection({ viewMode: "era", genderFilter: "male", eraFilter: "gdr", showAllStreets: true }, "00008"));
  });

  test("omits all defaults and removes every old managed parameter", () => {
    const old = `${BASE_URL}?view=nature&view=era&street=00008&street=09289&gender=female&category=adel&category=musiker&era=gdr&place=Sachsen&nature=Vögel&all=1`;
    expect(getUrlForSelection(old, selection())).toBe(BASE_URL);
    expect(getUrlForSelection(`${BASE_URL}?view=gender&gender=all&era=all&all=0`, selection())).toBe(BASE_URL);
  });

  test("preserves unrelated repeated parameters, path, and hash in an absolute URL", () => {
    const current = "https://example.com/nested/map%20view?tag=one&view=era&tag=two&empty=&street=00008&other=a%26b#map=13/51.05/13.74";
    const result = new URL(getUrlForSelection(current, selection({ viewMode: "foreign" }, "09289")));
    expect(result.origin).toBe("https://example.com");
    expect(result.pathname).toBe("/nested/map%20view");
    expect(result.hash).toBe("#map=13/51.05/13.74");
    expect([...result.searchParams]).toEqual([
      ["tag", "one"], ["tag", "two"], ["empty", ""], ["other", "a&b"],
      ["view", "foreign"], ["street", "09289"],
    ]);
  });

  test("validates enum values on write as well", () => {
    const value = selection({
      viewMode: "constructor" as ViewMode,
      genderFilter: "toString" as FilterState["genderFilter"],
      eraFilter: "__proto__" as FilterState["eraFilter"],
      categoryFilters: ["constructor", "adel", "toString"] as FilterState["categoryFilters"],
    });
    expect(getUrlForSelection(BASE_URL, value)).toBe(`${BASE_URL}?category=adel`);
  });

  test("does not mutate input selections or their arrays", () => {
    const value = selection({
      categoryFilters: ["adel", "adel", "musiker"],
      placeFilters: [" Sachsen ", "", "Sachsen"],
      natureFilters: [" Vögel ", "Vögel"],
    }, "00008");
    const original = structuredClone(value);
    Object.freeze(value.filters.categoryFilters);
    Object.freeze(value.filters.placeFilters);
    Object.freeze(value.filters.natureFilters);
    Object.freeze(value.filters);
    Object.freeze(value);
    getUrlForSelection(BASE_URL, value);
    expect(value).toEqual(original);
  });
});

describe("browser URL selection store", () => {
  test("reads the current search verbatim on every snapshot", () => {
    const browser = fakeWindow(`${BASE_URL}?place=B%C3%A4ume%20%26%20Str%C3%A4ucher#map`);
    expect(getUrlSelectionSnapshot()).toBe(browser.location.search);
    browser.location.href = `${BASE_URL}?view=era`;
    expect(getUrlSelectionSnapshot()).toBe("?view=era");
  });

  test("subscribes to popstate and safely removes only its own listeners", () => {
    const browser = fakeWindow();
    const listener = vi.fn();
    const other = vi.fn();
    const unsubscribe = subscribeToUrlSelection(listener);
    const unsubscribeOther = subscribeToUrlSelection(other);
    browser.location.search = "?view=era";
    browser.dispatchEvent(new Event("popstate"));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(other).toHaveBeenCalledTimes(1);
    expect(getUrlSelectionSnapshot()).toBe("?view=era");
    expect(browser.history.pushState).not.toHaveBeenCalled();

    unsubscribe();
    unsubscribe();
    browser.dispatchEvent(new Event("popstate"));
    updateUrlSelection(selection({ viewMode: "nature" }));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(other).toHaveBeenCalledTimes(3);
    unsubscribeOther();
  });

  test("pushes by default, preserves history.state, and notifies after the URL changes", () => {
    const state = { router: { index: 7 }, custom: ["retained"] };
    const browser = fakeWindow(`${BASE_URL}?tag=one&tag=two#map`, state);
    const listener = vi.fn(() => getUrlSelectionSnapshot());
    const unsubscribe = subscribeToUrlSelection(listener);
    const pushState = browser.history.pushState;
    const replaceState = browser.history.replaceState;
    const value = selection({ viewMode: "era" }, "00008");
    const expected = getUrlForSelection(browser.location.href, value);

    updateUrlSelection(value);
    expect(pushState).toHaveBeenCalledExactlyOnceWith(state, "", expected);
    expect(replaceState).not.toHaveBeenCalled();
    expect(browser.history.state).toBe(state);
    expect(browser.location.href).toBe(expected);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveReturnedWith(new URL(expected).search);
    expect(browser.history.pushState).toBe(pushState);
    expect(browser.history.replaceState).toBe(replaceState);
    unsubscribe();
  });

  test("replaces when requested and preserves null history.state", () => {
    const browser = fakeWindow();
    const listener = vi.fn();
    const unsubscribe = subscribeToUrlSelection(listener);
    updateUrlSelection(selection({ viewMode: "villages" }), true);
    expect(browser.history.replaceState).toHaveBeenCalledExactlyOnceWith(null, "", `${BASE_URL}?view=villages`);
    expect(browser.history.pushState).not.toHaveBeenCalled();
    expect(browser.history.state).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  test("functional updates read fresh URL state, including external history changes", () => {
    const browser = fakeWindow();
    updateUrlSelection(selection({ viewMode: "nature" }));
    const externalState = { external: true };
    browser.history.replaceState(externalState, "", `${BASE_URL}?tag=external&view=foreign&street=09289&place=%C3%96sterreich#external`);
    const updater = vi.fn((current: UrlSelection) => ({
      ...current,
      filters: { ...current.filters, showAllStreets: true },
    }));
    updateUrlSelection(updater);
    expect(updater).toHaveBeenCalledExactlyOnceWith(selection({ viewMode: "foreign", placeFilters: ["Österreich"] }, "09289"));
    expect(readUrlSelection(browser.location.search)).toEqual(selection({
      viewMode: "foreign", placeFilters: ["Österreich"], showAllStreets: true,
    }, "09289"));
    expect(browser.location.search).toContain("tag=external");
    expect(browser.location.hash).toBe("#external");
    expect(browser.history.pushState).toHaveBeenLastCalledWith(externalState, "", browser.location.href);

    updateUrlSelection((current) => ({ ...current, streetId: "00008" }));
    expect(readUrlSelection(browser.location.search).filters.showAllStreets).toBe(true);
    expect(readUrlSelection(browser.location.search).streetId).toBe("00008");
  });

  test("unchanged URLs neither write history nor notify, for push or replace", () => {
    const value = selection({ viewMode: "era", categoryFilters: ["adel"] }, "00008");
    const browser = fakeWindow(getUrlForSelection(`${BASE_URL}?tag=one#map`, value));
    const listener = vi.fn();
    const unsubscribe = subscribeToUrlSelection(listener);
    updateUrlSelection(value);
    updateUrlSelection(value, true);
    updateUrlSelection((current) => current);
    expect(browser.history.pushState).not.toHaveBeenCalled();
    expect(browser.history.replaceState).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();

    updateUrlSelection(selection());
    updateUrlSelection(selection());
    expect(browser.history.pushState).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  test("unsubscription keeps targeting the original window", () => {
    const original = fakeWindow();
    const listener = vi.fn();
    const unsubscribe = subscribeToUrlSelection(listener);
    fakeWindow();
    unsubscribe();
    original.dispatchEvent(new Event("popstate"));
    expect(listener).not.toHaveBeenCalled();
  });

  test("SSR snapshots are empty and subscriptions and writes are safe no-ops", () => {
    vi.stubGlobal("window", undefined);
    const listener = vi.fn();
    const updater = vi.fn(() => selection({ viewMode: "era" }));
    expect(getUrlSelectionSnapshot()).toBe("");
    const unsubscribe = subscribeToUrlSelection(listener);
    updateUrlSelection(selection());
    updateUrlSelection(updater);
    updateUrlSelection(updater, true);
    unsubscribe();
    unsubscribe();
    expect(listener).not.toHaveBeenCalled();
    expect(updater).not.toHaveBeenCalled();
  });
});
