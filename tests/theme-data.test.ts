import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import {
  filterFeatures,
  parseGeoJSON,
  type WFSGeoJSON,
} from "../src/lib/data.ts";
import { ANIMAL_BY_STREET_ID } from "../src/lib/animal-data.ts";
import { PLACE_BY_STREET_ID } from "../src/lib/place-data.ts";
import { PLANT_BY_STREET_ID } from "../src/lib/plant-data.ts";
import { getThemeGroupColor, THEME_BY_STREET_ID } from "../src/lib/theme-data.ts";
import { VILLAGE_BY_STREET_ID } from "../src/lib/village-data.ts";
import type { ThemeViewMode } from "../src/lib/types.ts";

const snapshot: WFSGeoJSON = JSON.parse(
  readFileSync(new URL("../data/streets.json", import.meta.url), "utf8"),
);
const parsed = parseGeoJSON(snapshot);

function streetsWithId(id: string) {
  return {
    ...parsed,
    features: parsed.features.filter(({ properties }) => properties.strIdent === id),
  };
}

function filterTheme(
  data: ReturnType<typeof streetsWithId>,
  view: ThemeViewMode | "unclassified",
  themeFilters: string[] = [],
) {
  return filterFeatures(data, false, view, "all", [], "all", [], [], themeFilters)
    .features;
}

describe("theme annotations", () => {
  test.each([
    ["08025", "Borsbergstraße", "landmarks", "Berge & Felsen", "Borsberg"],
    ["10054", "Liliensteinstraße", "landmarks", "Berge & Felsen", "Lilienstein"],
    ["07082", "Karpatenstraße", "landmarks", "Gebirge", "Karpaten"],
    ["14535", "Zschonergrund", "landmarks", "Gewässer & Täler", "Zschonergrund"],
    ["07450", "Fernsehturmstraße", "landmarks", "Bauwerke & Anlagen", "Fernsehturm Dresden"],
    ["00258", "Tuchmachergasse", "history", "Berufe & Handwerk", "Tuchmacher"],
    ["08164", "Trinitatisplatz", "history", "Kirche & Religion", "Trinitatiskirche"],
    ["12096", "Marienschachtweg", "history", "Bergbau", "Marienschacht"],
    ["09178", "Freischützstraße", "history", "Mythen, Sagen & Werke", "Der Freischütz (Weber)"],
    ["10100", "Straße des 17.Juni", "history", "Ereignisse & Ideale", "Volksaufstand vom 17. Juni 1953"],
    ["10088", "Sorbenstraße", "history", "Völker", "Sorben"],
  ] as const)("classifies %s (%s) in %s/%s as %s", (id, name, view, group, subject) => {
    const data = streetsWithId(id);
    expect(data.features.length).toBeGreaterThan(0);
    for (const { properties } of data.features) {
      expect(properties).toMatchObject({
        name,
        person: null,
        themeView: view,
        themeGroup: group,
        themeSubject: subject,
        themeClassificationMethod: "street-name-inference",
        themeClassificationConfidence: "medium",
      });
    }
  });

  test.each([
    ["10336", "landmarks", "Berge & Felsen", "Augustusberg bei Bad Gottleuba"],
    ["11003", "landmarks", "Berge & Felsen", "Anstieg zur Südhöhe"],
    ["12021", "landmarks", "Berge & Felsen", "Hahneberg"],
    ["12029", "landmarks", "Bauwerke & Anlagen", "Gastwirtschaft Zum Schweizerhäuschen"],
    ["12033", "history", "Kirche & Religion", "Kloster Altzella (historischer Zellescher Weg)"],
  ] as const)("uses the documented namesake for %s", (id, view, group, subject) => {
    const data = streetsWithId(id);
    expect(data.features.length).toBeGreaterThan(0);
    for (const { properties } of data.features) {
      expect(properties).toMatchObject({
        person: null,
        themeView: view,
        themeGroup: group,
        themeSubject: subject,
        themeClassificationMethod: "source-backed",
      });
    }
  });

  test("does not overlap with other taxonomies", () => {
    for (const id of Object.keys(THEME_BY_STREET_ID)) {
      expect(PLACE_BY_STREET_ID[id], id).toBeUndefined();
      expect(ANIMAL_BY_STREET_ID[id], id).toBeUndefined();
      expect(PLANT_BY_STREET_ID[id], id).toBeUndefined();
      expect(VILLAGE_BY_STREET_ID[id], id).toBeUndefined();
    }
  });

  test.each(Object.entries(THEME_BY_STREET_ID))(
    "shows %s only in its own view and group",
    (id, { view, group }) => {
      const data = streetsWithId(id);
      // A few directory streets (e.g. 07202) are absent from the WFS snapshot.
      if (data.features.length === 0) return;
      const otherView = view === "landmarks" ? "history" : "landmarks";

      expect(data.features.every(({ properties }) => !properties.person)).toBe(true);
      expect(filterTheme(data, view)).toEqual(data.features);
      expect(filterTheme(data, view, [group])).toEqual(data.features);
      expect(filterTheme(data, view, ["Not this group"])).toEqual([]);
      expect(filterTheme(data, otherView)).toEqual([]);
      expect(filterTheme(data, "unclassified")).toEqual([]);
    },
  );

  test("keeps theme views free of unannotated streets", () => {
    for (const view of ["landmarks", "history"] as const) {
      const shown = filterTheme(parsed, view);
      expect(shown.length).toBeGreaterThan(0);
      expect(shown.every(({ properties }) => properties.themeView === view)).toBe(true);
    }
  });

  test("gives every group within a view a distinct color", () => {
    for (const view of ["landmarks", "history"] as const) {
      const groups = [...new Set(
        Object.values(THEME_BY_STREET_ID)
          .filter((theme) => theme.view === view)
          .map((theme) => theme.group),
      )];
      const colors = groups.map(getThemeGroupColor);
      expect(new Set(colors).size).toBe(groups.length);
    }
  });
});
