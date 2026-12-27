import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { InfoPanel } from "../src/components/InfoPanel.tsx";
import { Legend } from "../src/components/Legend.tsx";
import { filterFeatures, getRouteCode, getStreetTaxonomy, listStreets, parseGeoJSON, ROUTE_COLORS, type WFSGeoJSON } from "../src/lib/data.ts";
import { PLACE_BY_STREET_ID } from "../src/lib/place-data.ts";
import { PLACE_EVIDENCE_BY_STREET_ID } from "../src/lib/place-evidence.ts";
import { PLACE_EVIDENCE_A_G } from "../src/lib/place-evidence/a-g.ts";
import { PLACE_EVIDENCE_H_P } from "../src/lib/place-evidence/h-p.ts";
import { PLACE_EVIDENCE_Q_Z } from "../src/lib/place-evidence/q-z.ts";
import { getStadtwikiTitle, getStreetTriviaLink } from "../src/lib/street-links.ts";
import { readUrlSelection } from "../src/lib/url-selection.ts";
import type { HistoricalEra, StreetCategory } from "../src/lib/types.ts";
import { REVIEWED_PLACES } from "./fixtures/place-review-cases.ts";

const snapshot: WFSGeoJSON = JSON.parse(
  readFileSync(new URL("../data/streets.json", import.meta.url), "utf8"),
);
const parsed = parseGeoJSON(snapshot);
const entries = Object.entries(PLACE_EVIDENCE_BY_STREET_ID);

function street(id: string) {
  const found = parsed.features.find(
    ({ properties }) => properties.strIdent === id,
  );
  if (!found) throw new Error(`Missing street ${id}`);
  return found.properties;
}

function renderStreet(id: string) {
  return renderToStaticMarkup(
    createElement(InfoPanel, { street: street(id), onClose: () => {} }),
  );
}

describe("reviewed place evidence", () => {
  test("classifies Schweizer Straße by the inn, not Switzerland", () => {
    const properties = street("12029");
    expect(getStreetTaxonomy(properties)).toMatchObject({ view: "landmarks", category: "Bauwerke & Anlagen" });
    expect(properties).toMatchObject({ placeName: null, placeGroup: null });
    const europe = filterFeatures(parsed, false, "foreign", "all", [], "all", []);
    expect(listStreets(europe.features).map(({ name }) => name)).not.toContain("Schweizer Straße");
    const details = renderStreet("12029");
    expect(details).toContain("https://www.dresden.de/de/rathaus/stadtbezirksaemter/plauen/geschichte/c_01.php");
    expect(details).toContain("Landeshauptstadt Dresden: Südvorstadt-West");
    expect(details).toContain("Gastwirtschaft Zum Schweizerhäuschen");
  });
  test("covers every linked review case and allows evidence for earlier annotations", () => {
    const linkedIds = REVIEWED_PLACES
      .filter(({ hasEvidence }) => hasEvidence)
      .map(({ id }) => id);
    const moduleIds = [
      ...Object.keys(PLACE_EVIDENCE_A_G),
      ...Object.keys(PLACE_EVIDENCE_H_P),
      ...Object.keys(PLACE_EVIDENCE_Q_Z),
    ];

    expect(linkedIds).toHaveLength(202);
    expect(new Set(linkedIds).size).toBe(linkedIds.length);
    expect(new Set(moduleIds).size).toBe(moduleIds.length);
    expect(moduleIds.sort()).toEqual(Object.keys(PLACE_EVIDENCE_BY_STREET_ID).sort());
    expect(moduleIds).toEqual(expect.arrayContaining(linkedIds));
  });

  test.each(entries)("validates and propagates evidence for %s", (id, evidence) => {
    expect(id).toMatch(/^\d{5}$/);
    expect(PLACE_BY_STREET_ID[id]).toBeDefined();
    expect(evidence.sources.length).toBeGreaterThan(0);
    expect(new Set(evidence.sources.map(({ url }) => url)).size)
      .toBe(evidence.sources.length);
    for (const source of evidence.sources) {
      expect(new URL(source.url).protocol).toBe("https:");
      expect(source.title.trim()).not.toBe("");
      expect(source.note.trim()).not.toBe("");
    }
    expect(street(id)).toMatchObject({
      placeEvidence: evidence,
      placeClassificationMethod: evidence.assessment === "documented"
        ? "source-backed"
        : "street-name-inference",
      placeClassificationConfidence: evidence.assessment === "documented"
        ? "high"
        : "medium",
    });
  });

  test.each([
    ["11294", "Brixener Straße"],
    ["06412", "Brühler Straße"],
    ["14069", "Hermsdorfer Straße"],
    ["05007", "Lößnitzstraße"],
    ["12164", "Hennersdorfer Weg"],
    ["09089", "Berggießhübler Straße"],
    ["12165", "Cämmerswalder Straße"],
    ["10069", "Dobritzer Straße"],
    ["13014", "Döhlener Straße"],
    ["12156", "Dorfhainer Straße"],
    ["06147", "Eibauer Straße"],
    ["03004", "Eisenberger Straße"],
    ["03111", "Gothaer Straße"],
    ["03114", "Ilmenauer Straße"],
    ["09018", "Kipsdorfer Straße"],
    ["12009", "Klingenberger Straße"],
    ["02001", "Kötzschenbroder Straße"],
    ["09079", "Lauensteiner Straße"],
    ["12031", "Leubnitzer Straße"],
    ["02014", "Lommatzscher Straße"],
    ["09175", "Meußlitzer Straße"],
    ["10042", "Mockritzer Straße"],
    ["13013", "Mohorner Straße"],
    ["07149", "Oberpoyritzer Straße"],
    ["11228", "Pestitzer Weg"],
    ["06010", "Pulsnitzer Straße"],
    ["05004", "Radeburger Straße"],
    ["13016", "Reisewitzer Straße"],
    ["06170", "Seifhennersdorfer Straße"],
    ["06030", "Stolpener Straße"],
    ["11025", "Strehlener Straße"],
    ["13018", "Waldheimer Straße"],
    ["08027", "Wehlener Straße"],
    ["07051", "Wilthener Straße"],
    ["14213", "Wölfnitzer Ring"],
  ])("marks explicit naming evidence for %s (%s) as source-backed", (id, name) => {
    expect(street(id)).toMatchObject({
      name,
      placeClassificationMethod: "source-backed",
      placeClassificationConfidence: "high",
      placeEvidence: { assessment: "documented" },
    });
  });

  test.each([
    ["09319", "Bregenzer Weg"],
    ["10350", "Bornaer Weg"],
    ["14032", "Hirschfelder Straße"],
    ["07065", "Neudecker Straße"],
    ["05332", "Rähnitzer Mühlweg"],
    ["11128", "Leubnitzer Höhe"],
    ["14026", "Löbtauer Straße"],
    ["03009", "Moritzburger Straße"],
    ["03015", "Moritzburger Platz"],
    ["11163", "Nickerner Straße"],
    ["10003", "Strehlener Platz"],
    ["09088", "Weesensteiner Straße"],
    ["09081", "Zinnwalder Straße"],
  ])("does not mistake a URL for proof for %s (%s)", (id, name) => {
    expect(street(id)).toMatchObject({
      name,
      placeClassificationMethod: "street-name-inference",
      placeClassificationConfidence: "medium",
      placeEvidence: { assessment: "inference" },
    });
  });

  test("leaves annotations without reviewed links at medium confidence", () => {
    expect(street("14170")).toMatchObject({
      name: "Brabschützer Straße",
      placeEvidence: null,
      placeClassificationMethod: "street-name-inference",
      placeClassificationConfidence: "medium",
    });
  });

  test("does not attach place evidence to unclassified streets", () => {
    expect(street("13012")).toMatchObject({
      name: "Frankenbergstraße",
      placeName: null,
      placeEvidence: null,
      placeClassificationMethod: null,
      placeClassificationConfidence: null,
    });
  });

  test("does not call historical or secondary evidence an official record", () => {
    expect(entries.some(
      ([id]) => PLACE_BY_STREET_ID[id].classificationMethod === "official-record",
    )).toBe(false);
  });
});


describe("routes and unclassified streets", () => {
  function renderGroups(search: string) {
      const { filters } = readUrlSelection(search);
      const filtered = filterFeatures(parsed, false, filters.viewMode, "all", [], "all", [], [], [], filters.routeFilters, filters.stadtwikiFilters);
      return renderToStaticMarkup(createElement(Legend, {
        filters,
        themePreference: "system",
        stats: { total: 0, namedAfterPerson: 0, female: 0, male: 0 },
        categoryCounts: {} as Record<StreetCategory, number>,
        eraCounts: {} as Record<HistoricalEra, number>,
        germanyCounts: {}, foreignCounts: {}, natureCounts: {},
        themeCounts: { landmarks: {}, history: {} },
        routeCounts: { BAB: 16, "Straba-Gleis": 9 },
        stadtwikiCounts: { found: 630, missing: 11, unknown: 0 },
        listedStreets: listStreets(filtered.features),
        selectedStreetId: null,
        onThemeChange() {}, onFilterChange() {}, onStreetSelect() {}, onAboutClick() {},
      }));
    }

  test("shows the full dataset with no active taxonomy and retains category colors", () => {
    const legend = renderGroups("?view=all");
    expect(legend).toContain("Alle Straßen");
    expect(legend).not.toContain('aria-pressed="true"');
    expect(filterFeatures(parsed, false, "all", "female", ["musiker"], "gdr", ["Sachsen"]))
      .toBe(parsed);
    const bridge = street("07004");
    expect(bridge.taxonomyColor).toBe(ROUTE_COLORS.Brücken);
    expect(getStreetTaxonomy(bridge)).toMatchObject({ taxonomy: "Verkehrswege", category: "Brücken" });
    expect(renderStreet("07004")).toContain("<strong>Verkehrswege</strong> · Brücken");
    expect(renderStreet("13012")).toContain("<strong>Unklassifiziert</strong> · Ohne Zuordnung");
    expect(street("13012").taxonomyColor).not.toBe(bridge.taxonomyColor);
  });

  test("lists both person and era categories, with the map taxonomy first", () => {
    const example = listStreets(parsed.features).find(({ person, era }) => person && era && era !== "unknown");
    if (!example) throw new Error("Missing street with a person and era");

    for (const viewMode of ["gender", "era"] as const) {
      const html = renderToStaticMarkup(createElement(InfoPanel, { street: example, viewMode, onClose() {} }));
      const first = viewMode === "gender" ? "Personen" : "Epoche";
      const other = viewMode === "gender" ? "Epoche" : "Personen";
      expect(html).toContain(`<strong>${first}</strong> · ${getStreetTaxonomy(example, viewMode).category}`);
      expect(html).toContain(`<strong>${other}</strong>`);
      expect(html.indexOf(`<strong>${first}</strong>`)).toBeLessThan(html.indexOf("Kartenfarbe"));
      expect(html.indexOf("Kartenfarbe")).toBeLessThan(html.indexOf(`<strong>${other}</strong>`));
    }
  });

  test("renders every view toggle without a separate disclosure", () => {
    const legend = renderGroups("");
    expect(legend).not.toContain("<details");
    expect(legend).toContain(">Alte Dorfkerne</button>");
    expect(legend).toContain(">Verkehrswege</button>");
    expect(legend).toContain(">Unklassifiziert</button>");
  });

  test("shows route lists only for checked groups", () => {
    const all = renderGroups("?view=routes");
    expect(all).not.toContain("legend-street-list");
    const selected = renderGroups("?view=routes&route=Straba-Gleis");
    expect(selected).toContain("Straba-Gleis-Hellerau");
    expect(selected).not.toContain("BAB A13");
  });
  test("shows only the selected Stadtwiki group and hides the empty unresolved group", () => {
    const all = renderGroups("?view=unclassified");
    expect(all).not.toContain("legend-street-list");
    expect(all).not.toContain("Stadtwiki offen");
    const missing = renderGroups("?view=unclassified&wiki=missing");
    expect(missing).toContain("Einsteinstraße (Trachau)");
    expect(missing).not.toContain("1.Steinweg");
    expect(missing).not.toContain("Grenzweg (SW)");
    expect(missing).not.toContain("Frankenbergstraße");
    const found = renderGroups("?view=unclassified&wiki=found");
    expect(found).toContain("Frankenbergstraße");
    expect(found).toContain("1.Steinweg");
    expect(found).toContain("Grenzweg (SW)");
  });


  test("limits Verkehrswege to the selected route groups", () => {
    const filtered = filterFeatures(parsed, false, "routes", "all", [], "all", [], [], [], ["BAB", "Straba-Gleis"]);
    const codes = listStreets(filtered.features).map(({ routeCode }) => routeCode);
    expect(new Set(codes)).toEqual(new Set(["BAB", "Straba-Gleis"]));
  });
  test("puts route prefixes in their own view, outside the unclassified view", () => {
    const routes = listStreets(filterFeatures(parsed, false, "routes", "all", [], "all", []).features);
    const unclassified = listStreets(filterFeatures(parsed, false, "unclassified", "all", [], "all", []).features);
    expect(routes.length).toBeGreaterThan(0);
    expect(routes.every(({ routeCode }) => routeCode !== null && Object.hasOwn(ROUTE_COLORS, routeCode))).toBe(true);
    expect(unclassified.every(({ routeCode }) => !routeCode)).toBe(true);
    expect(getRouteCode("öw  1 - Cossebaude")).toBe("ÖW");
    expect(getRouteCode("Blumenstraße")).toBeUndefined();
    expect(getRouteCode("Straba-Gleis-Hellerau")).toBe("Straba-Gleis");
    expect(getRouteCode("Straba-Gleisweg")).toBeUndefined();
    expect(getRouteCode("öfw100 - Strehlen")).toBe("ÖFW");
    expect(getRouteCode("ÖFW121- Loschwitz/Neustadt")).toBe("ÖFW");
    expect(getRouteCode("Schwebebahn Loschwitz-Oberloschwitz")).toBe("Bergbahnen");
    expect(getRouteCode("Standseilbahn Loschwitz - WHirsch")).toBe("Bergbahnen");
    expect(getRouteCode("Albertbrücke")).toBe("Brücken");
    expect(getRouteCode("Brückenstraße")).toBeUndefined();
    expect(getRouteCode("Bergbahnstraße")).toBeUndefined();
  });
});

describe("street trivia links", () => {
  test("omits Stadtwiki links for every Verkehrswege group", () => {
    const routes = filterFeatures(parsed, false, "routes", "all", [], "all", []);
    const examples = new Map(routes.features.map(({ properties }) => [properties.routeCode, properties]));
    expect(examples.size).toBe(Object.keys(ROUTE_COLORS).length);
    for (const { strIdent } of examples.values()) {
      expect(renderStreet(strIdent)).not.toContain("stadtwikidd.de");
    }
  });
  test("links to the street list’s targets, including district titles and redirects", () => {
    expect(getStadtwikiTitle("Badstraße (LB)")).toBe("Badstraße (Langebrück)");
    expect(getStadtwikiTitle("1.Steinweg")).toBe("1. Steinweg");
    expect(getStadtwikiTitle("Straße des 17.Juni")).toBe("Straße des 17. Juni");
    expect(getStadtwikiTitle("Emanuel-Goldberg-Platz")).toBe("Emanuel-Goldberg-Platz");
    expect(getStadtwikiTitle("Dorfstraße (CB)")).toBe("Dorfstraße (Gohlis)");
    expect(getStadtwikiTitle("Dorfstraße")).toBe("Dorfstraße (Niedersedlitz)");
    expect(getStadtwikiTitle("Hornweg (SW)")).toBe("Hornweg");
    expect(getStadtwikiTitle("Augustusweg (Trachau)")).toBe("Augustusweg");
    expect(renderStreet("13012")).toContain("/wiki/Frankenbergstra%C3%9Fe");
    expect(getStreetTriviaLink({ name: "Hellersiedlung Weg A", placeEvidence: null }).url)
      .toBe("https://www.stadtwikidd.de/wiki/Hellersiedlung_Weg_A");
  });

  test("distinguishes a checked miss from an unresolved lookup", () => {
    expect(getStadtwikiTitle("Einsteinstraße (Trachau)")).toBeNull();
    expect(getStadtwikiTitle("Kraftwerk Mitte")).toBeNull();
    expect(getStadtwikiTitle("Grenzweg (SW)")).toBe("Grenzweg (Weißig)");
    expect(getStadtwikiTitle("Nicht geprüfte Teststraße")).toBeUndefined();
  });
  test.each(["11294", "09319"])(
    "uses a recorded street article regardless of confidence for %s",
    (id) => {
      const link = getStreetTriviaLink(street(id));
      expect(link.label).toBe("Stadtwiki");
      expect(street(id).placeEvidence?.sources.some(
        ({ url }) => url === link.url,
      )).toBe(true);
    },
  );

  test("keeps the recorded disambiguation of a street article", () => {
    expect(getStreetTriviaLink(street("12092")).url).toBe(
      "https://www.stadtwikidd.de/wiki/Cunnersdorfer_Stra%C3%9Fe_(Cosch%C3%BCtz)",
    );
  });

  test.each(["03107", "03117", "03119"])(
    "offers a search without claiming an article exists for %s",
    (id) => {
      const properties = street(id);
      const link = getStreetTriviaLink(properties);
      const url = new URL(link.url);
      expect(url.origin).toBe("https://www.stadtwikidd.de");
      expect(url.pathname).toBe("/wiki/Spezial:Suche");
      expect(url.searchParams.get("search")).toBe(properties.name);
      expect(link.label).toBe("Stadtwiki");
      expect(link.title).toContain("suchen");
      expect(renderStreet(id)).toContain(link.url);
    },
  );

  test("encodes special characters as a single search query", () => {
    const name = "Straße & Platz #1?";
    const { url } = getStreetTriviaLink({ name, placeEvidence: null });
    const parsedUrl = new URL(url);
    expect(parsedUrl.searchParams.get("search")).toBe(name);
    expect(parsedUrl.searchParams.size).toBe(1);
    expect(parsedUrl.hash).toBe("");
  });

  test("prefers a street article from the list to a general naming overview", () => {
    expect(new URL(getStreetTriviaLink(street("09264")).url).pathname).toBe(
      "/wiki/Reichenhaller_Stra%C3%9Fe",
    );
  });

  test("keeps inferred metadata without displaying confidence alongside trivia", () => {
    expect(street("14170").placeClassificationConfidence).toBe("medium");
    const html = renderStreet("14170");
    expect(html).toContain(">Stadtwiki</a>");
    expect(html).not.toContain("mittlere Sicherheit");
    expect(html).not.toContain("Durch Quelle belegt");
    expect(html).not.toContain("<details");
  });
});

describe("place links in street details", () => {
  test.each([
    ["11294", "Brixen", "Brixener_Stra%C3%9Fe", "Brixen"],
    ["09319", "Bregenz", "Bregenzer_Weg", "Bregenz"],
    ["13014", "Döhlen", "D%C3%B6hlener_Stra%C3%9Fe", "D%C3%B6hlen_(Freital)"],
    ["13016", "Vorwerk Reisewitz", "Reisewitzer_Stra%C3%9Fe", "Dresden"],
  ])("shows only the street and place links for %s", (id, place, stadtwikiTitle, wikipediaTitle) => {
    const html = renderStreet(id);
    expect(html).toContain(`Namensort: ${place} ·`);
    expect(html.match(/<a /g)).toHaveLength(2);
    expect(html).toContain('rel="noopener noreferrer">Stadtwiki</a>');
    if (stadtwikiTitle) {
      expect(html).toContain(`href="https://www.stadtwikidd.de/wiki/${stadtwikiTitle}"`);
    }
    expect(html).toContain(`href="https://de.wikipedia.org/wiki/${wikipediaTitle}"`);
    expect(html).toContain('rel="noopener noreferrer">Wikipedia</a>');
    expect(html).not.toContain("Belege zur Zuordnung");
    expect(html).not.toContain("Quellen und Unsicherheit");
    expect(html).not.toContain("Wikisource");
    expect(html).not.toContain("März 1998");
  });

  test("does not require reviewed evidence to link a place", () => {
    expect(street("03007").placeEvidence).toBeNull();
    expect(renderStreet("03007")).toContain('href="https://de.wikipedia.org/wiki/Weimar"');
  });

  test("does not link Wikipedia for a street without a namesake place", () => {
    const html = renderStreet("13012");
    expect(html).toContain(">Stadtwiki</a>");
    expect(html).not.toContain(">Wikipedia</a>");
  });

  test.each(["11294", "09319", "14170", "13012"])(
    "omits the no-person disclaimer for street %s",
    (id) => {
      expect(renderStreet(id)).not.toContain(
        "Diese Straße ist nicht nach einer Person benannt.",
      );
    },
  );


  test("omits the confidence statement for Weimarische Straße", () => {
    const html = renderStreet("03007");
    expect(html).toContain("Weimarische Straße");
    expect(html).toContain("Namensort: Weimar · Thüringen");
    expect(html).toContain(">Stadtwiki</a>");
    expect(html).not.toContain("Zuordnung:");
    expect(html).not.toContain("Aus Straßenname abgeleitet");
    expect(html).not.toContain("mittlere Sicherheit");
    expect(html).not.toContain("hohe Sicherheit");
  });

  test.each([
    ["03007", "placeClassificationMethod", "placeClassificationConfidence", "Namensort:"],
    ["00118", "animalClassificationMethod", "animalClassificationConfidence", "Tier:"],
    ["00126", "plantClassificationMethod", "plantClassificationConfidence", "Pflanze:"],
    ["13099", "villageClassificationMethod", "villageClassificationConfidence", "Alter Dorfkern:"],
  ] as const)("hides all classification labels for %s (%s)", (id, methodKey, confidenceKey, detailLabel) => {
    for (const method of ["street-name-inference", "source-backed", "official-record"] as const) {
      for (const confidence of ["medium", "high"] as const) {
        const html = renderToStaticMarkup(createElement(InfoPanel, {
          street: { ...street(id), [methodKey]: method, [confidenceKey]: confidence },
          onClose: () => {},
        }));
        expect(html).toContain(detailLabel);
        expect(html).not.toContain("Zuordnung:");
        expect(html).not.toContain("Aus Straßenname abgeleitet");
        expect(html).not.toContain("Durch Quelle belegt");
        expect(html).not.toContain("Durch offizielle Quelle belegt");
        expect(html).not.toContain("mittlere Sicherheit");
        expect(html).not.toContain("hohe Sicherheit");
      }
    }
  });

  test("renders nothing without a selected street", () => {
    expect(renderToStaticMarkup(
      createElement(InfoPanel, { street: null, onClose: () => {} }),
    )).toBe("");
  });
});
