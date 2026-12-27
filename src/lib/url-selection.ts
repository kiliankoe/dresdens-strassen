/// <reference lib="dom" />

import {
  CATEGORY_LABELS,
  ERA_LABELS,
  isThemeView,
  type FilterState,
  type PersonGender,
  type ViewMode,
} from "./types";

export interface UrlSelection {
  filters: FilterState;
  streetId: string | null;
}

const VIEW_MODES: Record<ViewMode, true> = {
  all: true,
  gender: true,
  era: true,
  germany: true,
  foreign: true,
  nature: true,
  landmarks: true,
  history: true,
  villages: true,
  routes: true,
  unclassified: true,
};

const GENDERS: Record<PersonGender, true> = { female: true, male: true };
const MANAGED_KEYS = [
  "view", "street", "gender", "category", "era", "place", "nature", "theme", "route", "wiki",
    "all",
];
const CHANGE_EVENT = "dresdens-strassen:url-selection-change";

function enumValue<T extends string>(
  values: Record<T, unknown>,
  value: string | null,
): T | null {
  return value !== null && Object.prototype.hasOwnProperty.call(values, value)
    ? (value as T)
    : null;
}

function enumList<T extends string>(
  values: Record<T, unknown>,
  entries: string[],
): T[] {
  return [...new Set(entries.flatMap((entry) => {
    const value = enumValue(values, entry);
    return value === null ? [] : [value];
  }))];
}

function textList(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function streetIdValue(value: string | null): string | null {
  return value !== null && /^[0-9]{5}$/.test(value) ? value : null;
}

export function readUrlSelection(search: string): UrlSelection {
  const params = new URLSearchParams(search);
  return {
    filters: {
      showAllStreets: params.get("all") === "1",
      viewMode: enumValue(VIEW_MODES, params.get("view")) ?? "gender",
      genderFilter: enumValue(GENDERS, params.get("gender")) ?? "all",
      categoryFilters: enumList(CATEGORY_LABELS, params.getAll("category")),
      eraFilter: enumValue(ERA_LABELS, params.get("era")) ?? "all",
      placeFilters: textList(params.getAll("place")),
      natureFilters: textList(params.getAll("nature")),
      themeFilters: textList(params.getAll("theme")),
      routeFilters: textList(params.getAll("route")),
      stadtwikiFilters: textList(params.getAll("wiki")),
    },
    streetId: streetIdValue(params.get("street")),
  };
}

export function getActiveFilters(filters: FilterState): FilterState {
  const { viewMode } = filters;
  const isPersonView = viewMode === "gender" || viewMode === "era";
  const isPlaceView = viewMode === "germany" || viewMode === "foreign";
  return {
    ...filters,
    genderFilter: viewMode === "gender" ? filters.genderFilter : "all",
    eraFilter: viewMode === "era" ? filters.eraFilter : "all",
    categoryFilters: isPersonView ? filters.categoryFilters : [],
    placeFilters: isPlaceView ? filters.placeFilters : [],
    natureFilters: viewMode === "nature" ? filters.natureFilters : [],
    themeFilters: isThemeView(viewMode) ? filters.themeFilters : [],
    routeFilters: viewMode === "routes" ? filters.routeFilters : [],
    stadtwikiFilters: viewMode === "unclassified" ? filters.stadtwikiFilters : [],
    showAllStreets: isPersonView || isPlaceView ? filters.showAllStreets : false,
  };
}

export function toggleViewMode(filters: FilterState, mode: Exclude<ViewMode, "all">): FilterState {
  return getActiveFilters({
    ...filters,
    viewMode: filters.viewMode === mode ? "all" : mode,
    placeFilters: [],
    natureFilters: [],
    themeFilters: [],
    routeFilters: [],
    stadtwikiFilters: [],
  });
}

export function getUrlForSelection(
  currentUrl: string,
  selection: UrlSelection,
): string {
  const url = new URL(currentUrl);
  const params = url.searchParams;
  for (const key of MANAGED_KEYS) params.delete(key);

  const { filters } = selection;
  const view = enumValue(VIEW_MODES, filters.viewMode);
  const streetId = streetIdValue(selection.streetId);
  const gender = enumValue(GENDERS, filters.genderFilter);
  const era = enumValue(ERA_LABELS, filters.eraFilter);
  if (view !== null && view !== "gender") params.append("view", view);
  if (streetId !== null) params.append("street", streetId);
  if (gender !== null) params.append("gender", gender);
  for (const category of enumList(CATEGORY_LABELS, filters.categoryFilters)) {
    params.append("category", category);
  }
  if (era !== null) params.append("era", era);
  for (const place of textList(filters.placeFilters)) {
    params.append("place", place);
  }
  for (const nature of textList(filters.natureFilters)) {
    params.append("nature", nature);
  }
  for (const theme of textList(filters.themeFilters)) {
    params.append("theme", theme);
  }
  for (const route of textList(filters.routeFilters)) {
    params.append("route", route);
  }
  for (const group of textList(filters.stadtwikiFilters)) {
    params.append("wiki", group);
  }
  if (filters.showAllStreets) params.append("all", "1");
  return url.href;
}

export function getUrlSelectionSnapshot(): string {
  return typeof window === "undefined" ? "" : window.location.search;
}

export function subscribeToUrlSelection(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const target = window;
  target.addEventListener(CHANGE_EVENT, listener);
  target.addEventListener("popstate", listener);
  return () => {
    target.removeEventListener(CHANGE_EVENT, listener);
    target.removeEventListener("popstate", listener);
  };
}

export function updateUrlSelection(
  update: UrlSelection | ((current: UrlSelection) => UrlSelection),
  replace = false,
): void {
  if (typeof window === "undefined") return;
  const currentUrl = window.location.href;
  const selection = typeof update === "function"
    ? update(readUrlSelection(window.location.search))
    : update;
  const nextUrl = getUrlForSelection(currentUrl, selection);
  if (nextUrl === currentUrl) return;

  if (replace) {
    window.history.replaceState(window.history.state, "", nextUrl);
  } else {
    window.history.pushState(window.history.state, "", nextUrl);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
