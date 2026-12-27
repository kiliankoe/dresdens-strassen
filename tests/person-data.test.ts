import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { filterFeatures, parseGeoJSON, type WFSGeoJSON } from "../src/lib/data.ts";

const snapshot: WFSGeoJSON = JSON.parse(
  readFileSync(new URL("../data/streets.json", import.meta.url), "utf8"),
);

test.each([
  ["03124", "Augustusweg (Trachau)", "Kurfürst August oder August der Starke", "adel", "unknown", null],
  ["05167", "Augustusweg", "Kurfürst August oder August der Starke", "adel", "unknown", null],
  ["06141", "Alexanderstraße", "Alexander (Namensgeber nicht eindeutig geklärt)", "andere", "unknown", null],
  ["14307", "Albrechtshöhe", "Albrecht der Beherzte", "adel", "century16", "1500"],
] as const)("classifies %s (%s) without inventing dates", (id, name, person, category, era, deathYear) => {
  const data = parseGeoJSON({
    ...snapshot,
    features: snapshot.features.filter(({ properties }) => properties.str_ident === id),
  });
  expect(data.features.length).toBeGreaterThan(0);
  for (const { properties } of data.features) {
    expect(properties).toMatchObject({
      name, person, category, era, deathYear, isFemale: false,
      personSourceUrl: expect.stringMatching(/^https:\/\//),
    });
  }
  expect(filterFeatures(data, false, "unclassified", "all", [], "all", []).features).toEqual([]);
  expect(filterFeatures(data, false, "gender", "male", [category], "all", []).features).toEqual(data.features);
});

test("city person metadata takes precedence over a local annotation", () => {
  const feature = snapshot.features.find(({ properties }) => properties.str_ident === "06141")!;
  const data = parseGeoJSON({
    ...snapshot,
    features: [{
      ...feature,
      properties: { ...feature.properties, person: "Amtlicher Eintrag", zusatz: "Malerin", weiblich: "ja", gest: "† 1910 Dresden" },
    }],
  });
  expect(data.features[0].properties).toMatchObject({
    person: "Amtlicher Eintrag",
    personSourceUrl: null,
    description: "Malerin",
    deathYear: "1910",
    deathNote: "Dresden",
    isFemale: true,
    category: "kuenstler",
    era: "wilhelmine",
  });
});
