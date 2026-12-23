import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { InfoPanel } from "../src/components/InfoPanel.tsx";
import { parseGeoJSON, type WFSGeoJSON } from "../src/lib/data.ts";
import {
  getVillageBoundaryAreas,
  getVillageBoundaryMapUrl,
  getVillageBoundarySourceUrl,
  prepareVillageBoundaries,
  VILLAGE_BOUNDARY_ATTRIBUTION,
  VILLAGE_BOUNDARY_COLOR,
  VILLAGE_BOUNDARY_LICENSE_URL,
  VILLAGE_BOUNDARY_MAP_URL,
  VILLAGE_BOUNDARY_SOURCE_PAGE,
  VILLAGE_BOUNDARY_SOURCE_URL,
  type VillageBoundaryCollection,
} from "../src/lib/village-boundaries.ts";
import { VILLAGE_BY_STREET_ID } from "../src/lib/village-data.ts";

const snapshot: VillageBoundaryCollection = JSON.parse(
  readFileSync(new URL("../data/village-boundaries.json", import.meta.url), "utf8"),
);

const EXPECTED_VILLAGES_BY_ID = {
  "H-01-01": ["Briesnitz"],
  "H-01-03": ["Cotta"],
  "H-01-04": ["Coschütz"],
  "H-01-05": ["Dobritz"],
  "H-01-06": ["Dölzschen"],
  "H-01-07": ["Gorbitz"],
  "H-01-08": ["Gostritz"],
  "H-01-11": ["Kaditz"],
  "H-01-12": ["Kaitz"],
  "H-01-14": ["Pestitz"],
  "H-01-15": ["Klotzsche"],
  "H-01-16": ["Laubegast"],
  "H-01-17": ["Leuben"],
  "H-01-18": ["Leubnitz"],
  "H-01-19": ["Leutewitz"],
  "H-01-20": ["Löbtau"],
  "H-01-21": ["Lockwitz"],
  "H-01-23": ["Mickten"],
  "H-01-24": ["Mockritz"],
  "H-01-28": ["Omsewitz", "Burgstädtel"],
  "H-01-29": ["Pieschen"],
  "H-01-30": ["Plauen"],
  "H-01-32": ["Reick"],
  "H-01-33": ["Rochwitz"],
  "H-01-34": ["Roßthal"],
  "H-01-35": ["Seidnitz"],
  "H-01-36": ["Söbrigen"],
  "H-01-37": ["Sporbitz"],
  "H-01-38": ["Stetzsch"],
  "H-01-39": ["Strehlen"],
  "H-01-40": ["Tolkewitz"],
  "H-01-41": ["Trachau"],
  "H-01-42": ["Wachwitz"],
  "H-01-43": ["Wilschdorf"],
  "H-25": ["Podemus"],
};

function sourceFeature(id: string, name: string) {
  return {
    type: "Feature",
    properties: {
      verf_nr: id,
      schluessel: id,
      name1: "Erhaltungssatzung Historische Dorfkerne",
      name2: name,
      plan_stand: "In Kraft getreten",
    },
    geometry: structuredClone(snapshot.features[0].geometry),
  };
}

function source() {
  const features = snapshot.features.map((feature) => ({
    ...sourceFeature(feature.properties.ordinanceId, feature.properties.name),
    geometry: structuredClone(feature.geometry),
  }));
  return { type: "FeatureCollection", numberReturned: features.length, features };
}

function withExtraFeatures() {
  const input = source();
  input.features.push(
    sourceFeature("unreviewedAlias", "Dorfkern Leutwitz"),
    sourceFeature("H-08", '"Königswald"'),
    sourceFeature("H-11", "Ortsteil Altleuteritz"),
    sourceFeature("H-32", "Wohnanlage Altpieschen"),
    sourceFeature("H-38", "Wohnanlage Zeunerstraße"),
    sourceFeature("H-46 A", "-"),
    sourceFeature("unreviewed", "Dorfkern Gompitz"),
  );
  input.numberReturned = input.features.length;
  return input;
}

const coveredVillages = snapshot.features.flatMap((feature) => feature.properties.villages);

describe("village boundary snapshot", () => {
  test("contains exactly the reviewed ordinance-to-annotation mapping", () => {
    expect(snapshot.features).toHaveLength(35);
    expect(new Set(coveredVillages).size).toBe(36);
    expect(Object.fromEntries(snapshot.features.map(({ properties }) => [
      properties.ordinanceId, properties.villages,
    ]))).toEqual(EXPECTED_VILLAGES_BY_ID);
    const annotated = new Set(Object.values(VILLAGE_BY_STREET_ID).map(({ village }) => village));
    expect(annotated.size).toBe(50);
    for (const village of coveredVillages) expect(annotated.has(village), village).toBe(true);
    expect([...annotated].filter((village) => !coveredVillages.includes(village)).sort()).toEqual([
      "Friedersdorf", "Gomlitz", "Gompitz", "Gruna", "Kleinzschachwitz",
      "Mobschatz", "Naußlitz", "Nickern", "Räcknitz", "Striesen", "Torna",
      "Weixdorf", "Wölfnitz", "Übigau",
    ].sort());
  });

  test("keeps Gorbitz but does not invent Gruna or Gompitz boundaries", () => {
    expect(coveredVillages).toContain("Gorbitz");
    expect(coveredVillages).not.toContain("Gruna");
    expect(coveredVillages).not.toContain("Gompitz");
  });

  test.each([
    ["H-01-14", "Dorfkern Kleinpestiz", "Pestitz"],
    ["H-01-19", "Dorfkern Leutwitz", "Leutewitz"],
  ])("preserves the GIS spelling for ordinance-verified alias %s", (id, name, village) => {
    const expected = { ordinanceId: id, name, villages: [village] };
    expect(snapshot.features.find(({ properties }) => properties.ordinanceId === id)?.properties)
      .toEqual(expected);
    expect(getVillageBoundaryAreas(village)).toEqual([expected]);
    expect(getVillageBoundaryAreas(name.replace("Dorfkern ", ""))).toEqual([]);
    const input = source();
    const area = input.features.find(({ properties }) => properties.verf_nr === id);
    if (!area) throw new Error(`Missing source area ${id}`);
    area.properties.name2 = `Dorfkern ${village}`;
    expect(() => prepareVillageBoundaries(input)).toThrow(/Curated source properties changed/);
  });

  test("retains source names and one combined Omsewitz/Burgstädtel area", () => {
    const combined = snapshot.features.filter(({ properties }) => properties.villages.length > 1);
    expect(combined).toHaveLength(1);
    expect(combined[0].properties).toEqual({
      ordinanceId: "H-01-28",
      name: "Dorfkern Omsewitz/Burgstädtel",
      villages: ["Omsewitz", "Burgstädtel"],
    });
    expect(snapshot.features.find(({ properties }) => properties.ordinanceId === "H-01-18")?.properties)
      .toEqual({ ordinanceId: "H-01-18", name: "Dorfkern Leubnitz-Neuostra", villages: ["Leubnitz"] });
  });

  test("has valid WGS84 polygons, sorted IDs and documented source/license metadata", () => {
    expect(prepareVillageBoundaries(source()).features).toEqual(snapshot.features);
    const ids = snapshot.features.map(({ properties }) => properties.ordinanceId);
    expect(ids).toEqual([...ids].sort());
    expect(snapshot.features.some(({ geometry }) => geometry.type === "MultiPolygon")).toBe(true);
    expect(snapshot.source).toMatchObject({
      url: VILLAGE_BOUNDARY_SOURCE_URL,
      page: VILLAGE_BOUNDARY_SOURCE_PAGE,
      attribution: VILLAGE_BOUNDARY_ATTRIBUTION,
      license: "dl-de/by-2-0",
      licenseUrl: VILLAGE_BOUNDARY_LICENSE_URL,
      featureCount: expect.any(Number),
    });
    expect(Number.isInteger(snapshot.source.featureCount)).toBe(true);
    expect(snapshot.source.featureCount).toBeGreaterThanOrEqual(snapshot.features.length);
    expect(VILLAGE_BOUNDARY_ATTRIBUTION).not.toMatch(/<[^>]+>/);
    expect(VILLAGE_BOUNDARY_COLOR).toBe("#0891b2");
    expect(JSON.stringify(snapshot, null, 2) + "\n").toBe(
      readFileSync(new URL("../data/village-boundaries.json", import.meta.url), "utf8"),
    );
    const positions = (value: unknown): void => {
      expect(Array.isArray(value)).toBe(true);
      const array = value as unknown[];
      if (typeof array[0] === "number") {
        expect(array.every((n) => typeof n === "number" && Number.isFinite(n))).toBe(true);
        // Tighter than WGS84 bounds: catches accidentally swapped axes or another CRS.
        expect(array[0]).toBeGreaterThan(13);
        expect(array[0]).toBeLessThan(15);
        expect(array[1]).toBeGreaterThan(50);
        expect(array[1]).toBeLessThan(52);
      } else array.forEach(positions);
    };
    snapshot.features.forEach(({ geometry }) => positions(geometry.coordinates));
  });
});

describe("village outline sources in street details", () => {
  const streets: WFSGeoJSON = JSON.parse(
    readFileSync(new URL("../data/streets.json", import.meta.url), "utf8"),
  );
  const parsed = parseGeoJSON(streets);

  test.each(Object.entries(VILLAGE_BY_STREET_ID))(
    "shows only the known outline sources for %s (%s)",
    (id, { village }) => {
      const street = parsed.features.find(({ properties }) => properties.strIdent === id);
      if (!street) throw new Error(`Missing village street ${id}`);
      const html = renderToStaticMarkup(createElement(InfoPanel, {
        street: street.properties,
        onClose: () => {},
      }));
      const expectedAreas = snapshot.features
        .filter(({ properties }) => properties.villages.includes(village))
        .map(({ properties }) => properties);

      expect(getVillageBoundaryAreas(village)).toEqual(expectedAreas);
      expect(html).toContain(`Alter Dorfkern: ${village}`);
      expect(html).toContain(">Stadtwiki</a>");
      expect(html).not.toContain("Diese Straße ist nicht nach einer Person benannt.");
      expect(html).not.toContain("Zuordnung:");
      expect(html).not.toContain("mittlere Sicherheit");
      expect(html).not.toContain("<details");
      expect(html).not.toContain(VILLAGE_BOUNDARY_SOURCE_PAGE.replaceAll("&", "&amp;"));

      const links = [
        ...expectedAreas.map((area) => [
          getVillageBoundarySourceUrl(area.ordinanceId), "Landeshauptstadt Dresden",
        ]),
        [getVillageBoundaryMapUrl(street.properties.name), "Themenstadtplan"],
        [VILLAGE_BOUNDARY_LICENSE_URL, "dl-de/by-2-0"],
      ];
      if (expectedAreas.length > 0) {
        expect(html).toContain("<h3>Quellen zum Umriss</h3>");
        expect(html).toContain("Schutzgebietsgrenzen, keine historischen Ortsgrenzen");
        expect(html).toContain(VILLAGE_BOUNDARY_ATTRIBUTION);
        for (const area of expectedAreas) {
          expect(html).toContain(`${area.name} · ${area.ordinanceId}`);
        }
        for (const [url, label] of links) {
          expect(html).toContain(`href="${url.replaceAll("&", "&amp;")}"`);
          expect(html).toContain(`>${label}</a>`);
        }
        expect(html).toContain('target="_blank"');
        expect(html).toContain('rel="noopener noreferrer"');
      } else {
        expect(html).not.toContain("Quellen zum Umriss");
        for (const [url] of links) {
          expect(html).not.toContain(`href="${url.replaceAll("&", "&amp;")}"`);
        }
      }
    },
  );

  test("links every outline to its own official record rather than the whole layer", () => {
    const urls = snapshot.features.map(({ properties }) => {
      const url = new URL(getVillageBoundarySourceUrl(properties.ordinanceId));
      expect(url.origin).toBe("https://kommisdd.dresden.de");
      expect(url.pathname).toBe("/net4/public/ogcapi/collections/L356/items");
      expect(url.searchParams.get("filter")).toBe(`verf_nr=="${properties.ordinanceId}"`);
      expect(url.searchParams.size).toBe(1);
      return url.toString();
    });
    expect(new Set(urls).size).toBe(snapshot.features.length);
    expect(getVillageBoundarySourceUrl(getVillageBoundaryAreas("Omsewitz")[0].ordinanceId))
      .toBe(getVillageBoundarySourceUrl(getVillageBoundaryAreas("Burgstädtel")[0].ordinanceId));
  });

  test.each(["Altgorbitz", "Altroßthal", "Altstraße & Platz #1?"])(
    "opens the conservation layer at the selected street %s",
    (name) => {
      const url = new URL(getVillageBoundaryMapUrl(name));
      expect(url.origin).toBe(new URL(VILLAGE_BOUNDARY_MAP_URL).origin);
      expect(url.searchParams.get("TH")).toBe("SPA_ERHALTGSATZ");
      expect(url.searchParams.get("STRASSE")).toBe(name);
      expect(url.searchParams.size).toBe(2);
      expect(url.hash).toBe("");
    },
  );

  test("does not guess an outline for an unknown village or mutate the mapping", () => {
    expect(getVillageBoundaryAreas("Unknown")).toEqual([]);
    const areas = getVillageBoundaryAreas("Omsewitz");
    areas[0].villages.push("Gruna");
    expect(getVillageBoundaryAreas("Gruna")).toEqual([]);
    expect(getVillageBoundaryAreas("Omsewitz")[0]).toEqual({
      ordinanceId: "H-01-28",
      name: "Dorfkern Omsewitz/Burgstädtel",
      villages: ["Omsewitz", "Burgstädtel"],
    });
  });
});

describe("prepareVillageBoundaries", () => {
  test("selects by reviewed ID, not district-name substrings or guessed aliases", () => {
    expect(prepareVillageBoundaries(withExtraFeatures()).features).toEqual(snapshot.features);
  });

  test("preserves coordinates, removes crs/export artefacts and does not mutate input", () => {
    const input = { ...source(), crs: { type: "name" }, timeStamp: "unstable" };
    Object.assign(input.features[0], { crs: {}, id: "unstable" });
    Object.assign(input.features[0].geometry, { crs: {} });
    const before = structuredClone(input);
    const output = prepareVillageBoundaries(input);
    expect(input).toEqual(before);
    expect(output.features).toEqual(snapshot.features);
    expect(JSON.stringify(output)).not.toMatch(/"crs"|"timeStamp"|"id"/);
    input.features.reverse();
    expect(prepareVillageBoundaries(input)).toEqual(output);
    output.features[0].properties.villages.push("mutation");
    expect(prepareVillageBoundaries(input).features).toEqual(snapshot.features);
  });

  test("accepts polygon holes, multipolygons and extra coordinate dimensions unchanged", () => {
    const input = source();
    const ring = [[13.7, 51, 0], [13.8, 51, 0], [13.8, 51.1, 0], [13.7, 51, 0]];
    input.features[0].geometry = { type: "MultiPolygon", coordinates: [[ring, ring], [ring]] };
    expect(prepareVillageBoundaries(input).features[0].geometry).toEqual(input.features[0].geometry);
  });

  test.each([null, {}, { type: "FeatureCollection", features: null }])("rejects malformed collections: %j", (input) => {
    expect(() => prepareVillageBoundaries(input)).toThrow(/FeatureCollection/);
  });

  test("rejects missing and duplicate curated IDs", () => {
    const input = source();
    input.features.shift();
    input.numberReturned--;
    expect(() => prepareVillageBoundaries(input)).toThrow(/Missing curated ordinances: H-01-01/);
    input.features.push(input.features[0]);
    input.numberReturned++;
    expect(() => prepareVillageBoundaries(input)).toThrow(/Duplicate curated ordinance/);
  });

  test.each([
    { numberReturned: 1000 },
    { numberReturned: undefined },
    { numberMatched: 74 },
    { links: [{ rel: "next", href: "https://example.org/page2" }] },
    { links: {} },
    { links: [null] },
  ])("rejects truncated pages or malformed pagination: %j", (metadata) => {
    expect(() => prepareVillageBoundaries({ ...source(), ...metadata })).toThrow(/page|pagination/);
  });

  test.each([
    { verf_nr: null }, { schluessel: null }, { name1: "" }, { name2: null },
    { name2: "Dorfkern renamed" }, { schluessel: "H-01-01.1" },
    { plan_stand: "Aufstellung/Einleitung des Verfahrens" },
  ])("rejects invalid or changed source properties: %j", (properties) => {
    const input = source();
    Object.assign(input.features[0].properties, properties);
    expect(() => prepareVillageBoundaries(input)).toThrow(/propert/);
  });

  test.each([
    null,
    { type: "Point", coordinates: [13.7, 51] },
    { type: "Polygon", coordinates: [] },
    { type: "MultiPolygon", coordinates: [] },
    { type: "MultiPolygon", coordinates: [[]] },
    { type: "Polygon", coordinates: [[[13, 51], [14, 51], [13, 51]]] },
    { type: "Polygon", coordinates: [[[13, 51], [14, 51], [14, 52], [13, 52]]] },
    { type: "Polygon", coordinates: [[[181, 51], [14, 51], [14, 52], [181, 51]]] },
    { type: "Polygon", coordinates: [[[13, 91], [14, 51], [14, 52], [13, 91]]] },
    { type: "Polygon", coordinates: [[[13, 51], [NaN, 51], [14, 52], [13, 51]]] },
    { type: "Polygon", coordinates: [[[13, 51], [14, Infinity], [14, 52], [13, 51]]] },
  ])("rejects invalid geometry: %j", (geometry) => {
    const input = source();
    Object.assign(input.features[0], { geometry });
    expect(() => prepareVillageBoundaries(input)).toThrow(/geometry/);
  });

  test("also validates unselected features rather than hiding malformed source data", () => {
    const input = withExtraFeatures();
    Object.assign(input.features[input.features.length - 1], { geometry: null });
    expect(() => prepareVillageBoundaries(input)).toThrow(/geometry/);
    Object.assign(input.features[0], { properties: null });
    expect(() => prepareVillageBoundaries(input)).toThrow(/properties/);
  });
});
