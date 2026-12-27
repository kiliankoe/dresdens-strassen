import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import {
  filterFeatures,
  listStreets,
  parseGeoJSON,
  type WFSGeoJSON,
} from "../src/lib/data.ts";
import { VILLAGE_BY_STREET_ID } from "../src/lib/village-data.ts";
import { REVIEWED_PLACES } from "./fixtures/place-review-cases.ts";

function feature(
  strIdent: string,
  name: string,
  person: string | null = null,
  weiblich: string | null = null,
  zusatz: string | null = null,
) {
  return {
    type: "Feature",
    geometry: { type: "LineString", coordinates: [[13.7, 51.0], [13.8, 51.1]] },
    properties: {
      str_ident: strIdent,
      strasse: name,
      strasse_kurz: name,
      person,
      zusatz,
      geb: null,
      gest: null,
      weiblich,
    },
  };
}

test("lists filtered streets alphabetically, once per ID rather than per segment or name", () => {
  const data = parseGeoJSON({
    type: "FeatureCollection",
    features: [
      feature("14380", "Amselgrund"),
      feature("07045", "Amselsteg"),
      feature("04043", "Amselweg"),
      feature("04043", "Amselweg"),
      feature("06114", "Eichhörnchenweg"),
      feature("10137", "Amselweg"),
    ].reverse(),
  });
  const visible = filterFeatures(data, false, "nature", "all", [], "all", [], ["Vögel"]);

  expect(listStreets(visible.features).map(({ strIdent }) => strIdent)).toEqual([
    "14380", "07045", "04043", "10137",
  ]);
  expect(visible.features).toHaveLength(5);
});

describe("village annotations", () => {
  test.each([
    ["13099", "Altgorbitz", "Gorbitz"],
    ["14413", "Altgompitz", "Gompitz"],
    ["09289", "Altgruna", "Gruna"],
  ])("enriches %s (%s) with village %s", (streetId, name, village) => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [feature(streetId, name)],
    } as WFSGeoJSON);

    expect(data.features[0]?.properties).toMatchObject({
      villageName: village,
      villageClassificationMethod: "street-name-inference",
      villageClassificationConfidence: "medium",
    });
  });

  test("filters village centres using the existing filter arguments", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [
        feature("13099", "Altgorbitz"),
        feature("14413", "Altgompitz"),
        feature("09289", "Altgruna"),
        feature("14003", "Hamburger Straße"),
        feature("99999", "Personenstraße", "Eine Person"),
        feature("99998", "Unbekannte Straße"),
      ],
    } as WFSGeoJSON);

    const filtered = filterFeatures(
      data,
      false,
      "villages",
      "all",
      [],
      "all",
      [],
      [],
    );

    expect(filtered.features.map((street) => street.properties.strIdent)).toEqual([
      "13099",
      "14413",
      "09289",
    ]);
  });

  test.each([
    ["00181", "Altmarkt"],
    ["07341", "Alte Dorfstraße"],
    ["07547", "Alter Bahndamm"],
    ["09085", "Altenberger Platz"],
    ["09084", "Altenberger Straße"],
    ["12033", "Altenzeller Straße"],
    ["14231", "Altgorbitzer Ring"],
    ["04048", "Altwilschdorfer Weg"],
    ["13129", "Altfrankener Dorfstraße"],
    ["13141", "Altfrankener Höhe"],
    ["13029", "Altfrankener Straße"],
    ["14401", "Altnossener Straße"],
    ["14034", "Altonaer Straße"],
    ["14500", "Alt-Leuteritzer Ring"],
    ["10156", "Dorfstraße"],
    ["07397", "Dorfstraße (SW)"],
    ["14331", "Dorfstraße (CB)"],
    ["14414", "Ockerwitzer Dorfstraße"],
    ["14415", "Roitzscher Dorfstraße"],
    ["99997", "Altgruna"],
  ])("does not infer a village from uncurated %s (%s)", (streetId, name) => {
    expect(VILLAGE_BY_STREET_ID[streetId]).toBeUndefined();

    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [feature(streetId, name)],
    } as WFSGeoJSON);

    expect(data.features[0]?.properties).toMatchObject({
      villageName: null,
      villageClassificationMethod: null,
      villageClassificationConfidence: null,
    });
    expect(
      filterFeatures(data, false, "villages", "all", [], "all", [], []).features,
    ).toEqual([]);
  });

  test("all 50 curated IDs exist with their exact direct Alt+village name", () => {
    const dataset: WFSGeoJSON = JSON.parse(
      readFileSync(new URL("../data/streets.json", import.meta.url), "utf8"),
    );
    const streetsById = new Map(
      dataset.features.map(({ properties }) => [
        properties.str_ident,
        properties.strasse,
      ]),
    );
    const annotations = Object.entries(VILLAGE_BY_STREET_ID);

    expect(annotations).toHaveLength(50);
    for (const [streetId, annotation] of annotations) {
      expect(streetsById.get(streetId), streetId).toBe(
        `Alt${annotation.village.toLocaleLowerCase("de-DE")}`,
      );
      expect(annotation).toMatchObject({
        classificationMethod: "street-name-inference",
        classificationConfidence: "medium",
      });
    }
  });
});

describe("reviewed place references in the street snapshot", () => {
  const snapshot: WFSGeoJSON = JSON.parse(
    readFileSync(new URL("../data/streets.json", import.meta.url), "utf8"),
  );
  const parsed = parseGeoJSON(snapshot);

  test.each([
    ["02001", "Kötzschenbroder Straße", "Kötzschenbroda", "Sachsen"],
    ["02014", "Lommatzscher Straße", "Lommatzsch", "Sachsen"],
    ["03004", "Eisenberger Straße", "Eisenberg bei Moritzburg", "Sachsen"],
    ["03009", "Moritzburger Straße", "Moritzburg", "Sachsen"],
    ["03015", "Moritzburger Platz", "Moritzburg", "Sachsen"],
    ["03111", "Gothaer Straße", "Gotha", "Thüringen"],
    ["03114", "Ilmenauer Straße", "Ilmenau", "Thüringen"],
    ["05004", "Radeburger Straße", "Radeburg", "Sachsen"],
    ["06010", "Pulsnitzer Straße", "Pulsnitz", "Sachsen"],
    ["06030", "Stolpener Straße", "Stolpen", "Sachsen"],
    ["06147", "Eibauer Straße", "Eibau", "Sachsen"],
    ["06170", "Seifhennersdorfer Straße", "Seifhennersdorf", "Sachsen"],
    ["07051", "Wilthener Straße", "Wilthen", "Sachsen"],
    ["07149", "Oberpoyritzer Straße", "Oberpoyritz", "Dresden"],
    ["08027", "Wehlener Straße", "Stadt Wehlen", "Sachsen"],
    ["09018", "Kipsdorfer Straße", "Kipsdorf", "Sachsen"],
    ["09079", "Lauensteiner Straße", "Lauenstein", "Sachsen"],
    ["09081", "Zinnwalder Straße", "Zinnwald", "Sachsen"],
    ["09088", "Weesensteiner Straße", "Weesenstein", "Sachsen"],
    ["09089", "Berggießhübler Straße", "Berggießhübel", "Sachsen"],
    ["09175", "Meußlitzer Straße", "Meußlitz", "Dresden"],
    ["10003", "Strehlener Platz", "Strehlen", "Dresden"],
    ["10042", "Mockritzer Straße", "Mockritz", "Dresden"],
    ["10069", "Dobritzer Straße", "Dobritz", "Dresden"],
    ["11025", "Strehlener Straße", "Strehlen", "Dresden"],
    ["11128", "Leubnitzer Höhe", "Leubnitz", "Dresden"],
    ["11163", "Nickerner Straße", "Nickern", "Dresden"],
    ["11228", "Pestitzer Weg", "Kleinpestitz", "Dresden"],
    ["12009", "Klingenberger Straße", "Klingenberg", "Sachsen"],
    ["12031", "Leubnitzer Straße", "Leubnitz", "Dresden"],
    ["12156", "Dorfhainer Straße", "Dorfhain", "Sachsen"],
    ["12165", "Cämmerswalder Straße", "Cämmerswalde", "Sachsen"],
    ["13013", "Mohorner Straße", "Mohorn", "Sachsen"],
    ["13014", "Döhlener Straße", "Döhlen", "Sachsen"],
    ["13016", "Reisewitzer Straße", "Vorwerk Reisewitz", "Dresden"],
    ["13018", "Waldheimer Straße", "Waldheim", "Sachsen"],
    ["14026", "Löbtauer Straße", "Löbtau", "Dresden"],
    ["14213", "Wölfnitzer Ring", "Wölfnitz", "Dresden"],
  ])("classifies %s (%s) as %s in %s", (streetId, name, place, group) => {
    const data = {
      ...parsed,
      features: parsed.features.filter(({ properties }) => properties.strIdent === streetId),
    };

    expect(data.features.length).toBeGreaterThan(0);
    for (const { properties } of data.features) {
      expect(properties).toMatchObject({
        name,
        person: null,
        placeName: place,
        placeGroup: group,
        placeKind: group === "Dresden" ? "city" : "bundesland",
      });
    }
    expect(filterFeatures(data, false, "germany", "all", [], "all", [group]).features)
      .toEqual(data.features);
    expect(filterFeatures(data, false, "unclassified", "all", [], "all", []).features)
      .toEqual([]);
  });

  test.each([
    ["13004", "Bünauplatz"],
    ["13019", "Bünaustraße"],
  ])("keeps %s (%s) classified as a person, not a town", (streetId, name) => {
    const data = {
      ...parsed,
      features: parsed.features.filter(({ properties }) => properties.strIdent === streetId),
    };

    expect(data.features.length).toBeGreaterThan(0);
    for (const { properties } of data.features) {
      expect(properties).toMatchObject({
        name,
        person: "Heinrich Graf von Bünau",
        placeName: null,
        placeGroup: null,
      });
    }
    expect(filterFeatures(data, false, "unclassified", "all", [], "all", []).features)
      .toEqual([]);
    expect(filterFeatures(data, false, "gender", "all", [], "all", []).features)
      .toEqual(data.features);
  });

  test("does not mistake the field name Frankenberg for the town", () => {
    const streets = parsed.features.filter(({ properties }) => properties.strIdent === "13012");

    expect(streets.length).toBeGreaterThan(0);
    for (const { properties } of streets) {
      expect(properties).toMatchObject({
        name: "Frankenbergstraße",
        placeName: null,
        placeGroup: null,
      });
    }
  });

  test("does not classify an uncurated ID by a matching street name", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [feature("99997", "Waldheimer Straße")],
    } as WFSGeoJSON);

    expect(data.features[0]?.properties.placeName).toBeNull();
    expect(filterFeatures(data, false, "unclassified", "all", [], "all", []).features)
      .toEqual(data.features);
  });
});

describe("full unclassified-list place review", () => {
  const snapshot: WFSGeoJSON = JSON.parse(
    readFileSync(new URL("../data/streets.json", import.meta.url), "utf8"),
  );
  const parsed = parseGeoJSON(snapshot);
  test("keeps a unique regression case for every reviewed addition", () => {
    expect(REVIEWED_PLACES).toHaveLength(460);
    expect(new Set(REVIEWED_PLACES.map(({ id }) => id)).size)
      .toBe(REVIEWED_PLACES.length);
    for (const { id, name, place, group } of REVIEWED_PLACES) {
      expect(id).toMatch(/^\d{5}$/);
      for (const value of [name, place, group]) {
        expect(value.trim()).not.toBe("");
      }
    }
  });

  test.each(REVIEWED_PLACES)(
    "classifies $id ($name) as $place in $group",
    ({ id, name, place, group, kind }) => {
      const data = {
        ...parsed,
        features: parsed.features.filter(
          ({ properties }) => properties.strIdent === id,
        ),
      };
      const view = kind === "country" ? "foreign" : "germany";
      const otherView = kind === "country" ? "germany" : "foreign";

      expect(data.features.length).toBeGreaterThan(0);
      for (const { properties } of data.features) {
        expect(properties).toMatchObject({
          name,
          person: null,
          placeName: place,
          placeGroup: group,
          placeKind: kind,
        });
      }
      expect(
        filterFeatures(data, false, view, "all", [], "all", [group]).features,
      ).toEqual(data.features);
      expect(
        filterFeatures(data, false, otherView, "all", [], "all", []).features,
      ).toEqual([]);
      expect(
        filterFeatures(data, false, view, "all", [], "all", ["Not this group"])
          .features,
      ).toEqual([]);
      expect(
        filterFeatures(data, false, "unclassified", "all", [], "all", []).features,
      ).toEqual([]);
    },
  );

  test.each([
    ["06007", "Bischofswerder Straße"],
    ["09318", "Feldkirchner Weg"],
    ["05203", "Granitzer Weg"],
    ["10277", "Gohrischstraße"],
    ["04036", "Lößnitzweg"],
    ["09322", "Oberndorfer Weg"],
    ["09332", "Seefelder Weg"],
    ["06171", "Ullersdorf-Langebrücker Straße"],
    ["03025", "Rehefelder Straße"],
    ["13012", "Frankenbergstraße"],
    ["12029", "Schweizer Straße"],
    ["08031", "Wartburgstraße"],
  ])("does not turn unresolved or non-town %s (%s) into a town", (id, name) => {
    const streets = parsed.features.filter(
      ({ properties }) => properties.strIdent === id,
    );

    expect(streets.length).toBeGreaterThan(0);
    for (const { properties } of streets) {
      expect(properties).toMatchObject({ name, placeName: null, placeGroup: null });
    }
  });
});

describe("place annotations", () => {
  test("enriches annotated streets with their place group", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [feature("14003", "Hamburger Straße")],
    } as WFSGeoJSON);

    expect(data.features[0]?.properties).toMatchObject({
      placeName: "Hamburg",
      placeGroup: "Stadtstaaten",
      placeKind: "bundesland",
      placeClassificationMethod: "street-name-inference",
      placeClassificationConfidence: "medium",
    });
  });

  test("classifies newly indexed German city references", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [feature("03006", "Hallesche Straße")],
    } as WFSGeoJSON);

    expect(data.features[0]?.properties).toMatchObject({
      placeName: "Halle (Saale)",
      placeGroup: "Sachsen-Anhalt",
      placeKind: "bundesland",
    });
  });

  test("classifies town references across Bundesländer", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [
        feature("06052", "Bautzner Straße"),
        feature("05151", "Rostocker Straße"),
        feature("12067", "Karlsruher Straße"),
        feature("13072", "Koblenzer Straße"),
      ],
    } as WFSGeoJSON);

    expect(data.features.map((street) => street.properties.placeGroup)).toEqual([
      "Sachsen",
      "Mecklenburg-Vorpommern",
      "Baden-Württemberg",
      "Rheinland-Pfalz",
    ]);
  });

  test("groups Dresden localities under Dresden", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [feature("01022", "Übigauer Straße")],
    } as WFSGeoJSON);

    expect(data.features[0]?.properties).toMatchObject({
      placeName: "Übigau",
      placeGroup: "Dresden",
      placeKind: "city",
    });
  });

  test("leaves streets without an annotation unclassified", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [feature("99999", "Unbekannte Straße")],
    } as WFSGeoJSON);

    expect(data.features[0]?.properties).toMatchObject({
      placeName: null,
      placeGroup: null,
      placeKind: null,
    });
  });

  test("shows selected annotated streets without a person in place mode", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [
        feature("14003", "Hamburger Straße"),
        feature("12049", "Münchner Straße"),
        feature("99999", "Unbekannte Straße"),
      ],
    } as WFSGeoJSON);

    const filtered = filterFeatures(
      data,
      false,
      "germany",
      "all",
      [],
      "all",
      ["Stadtstaaten", "Bayern"],
      [],
    );

    expect(filtered.features.map((street) => street.properties.strIdent)).toEqual([
      "14003",
      "12049",
    ]);
  });

  test("filters foreign town references by country", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [
        feature("00200", "Budapester Straße"),
        feature("00008", "Straßburger Platz"),
        feature("14003", "Hamburger Straße"),
      ],
    } as WFSGeoJSON);

    const filtered = filterFeatures(
      data,
      false,
      "foreign",
      "all",
      [],
      "all",
      ["Ungarn"],
      [],
    );

    expect(filtered.features.map((street) => street.properties.strIdent)).toEqual([
      "00200",
    ]);
  });

  test("filters animal references in the nature taxonomy", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [
        feature("00118", "Falkenstraße"),
        feature("06063", "Wolfsgasse"),
        feature("99999", "Unbekannte Straße"),
      ],
    } as WFSGeoJSON);

    expect(data.features[0]?.properties).toMatchObject({
      animal: "Falke",
      animalGroup: "Vögel",
      animalClassificationMethod: "street-name-inference",
      animalClassificationConfidence: "medium",
    });

    const filtered = filterFeatures(
      data,
      false,
      "nature",
      "all",
      [],
      "all",
      [],
      ["Vögel"],
    );

    expect(filtered.features.map((street) => street.properties.strIdent)).toEqual([
      "00118",
    ]);
  });

  test("filters plant references in the nature taxonomy", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [
        feature("05018", "Ahornstraße"),
        feature("00126", "Rosenstraße"),
        feature("99999", "Unbekannte Straße"),
      ],
    } as WFSGeoJSON);

    expect(data.features[0]?.properties).toMatchObject({
      plant: "Ahorn",
      plantGroup: "Bäume & Sträucher",
      plantClassificationMethod: "street-name-inference",
      plantClassificationConfidence: "medium",
    });

    const filtered = filterFeatures(
      data,
      false,
      "nature",
      "all",
      [],
      "all",
      [],
      ["Bäume & Sträucher"],
    );

    expect(filtered.features.map((street) => street.properties.strIdent)).toEqual([
      "05018",
    ]);
  });

  test("shows only streets still unclassified", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [
        feature("99999", "Unbekannte Straße"),
        feature("14003", "Hamburger Straße"),
        feature("00118", "Falkenstraße"),
        feature("13099", "Altgorbitz"),
        feature("14413", "Altgompitz"),
        feature("09289", "Altgruna"),
        feature("99998", "Am Wasser"),
      ],
    } as WFSGeoJSON);

    const filtered = filterFeatures(
      data,
      false,
      "unclassified",
      "all",
      [],
      "all",
      [],
      [],
    );

    expect(filtered.features.map((street) => street.properties.strIdent)).toEqual([
      "99999",
    ]);
  });

  test("keeps the person-only default outside place mode", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [
        feature("14003", "Hamburger Straße"),
        feature("99999", "Personenstraße", "Eine Person"),
      ],
    } as WFSGeoJSON);

    const filtered = filterFeatures(
      data,
      false,
      "gender",
      "all",
      [],
      "all",
      [],
      [],
    );

    expect(filtered.features.map((street) => street.properties.strIdent)).toEqual([
      "99999",
    ]);
  });

  test("combines selected person categories", () => {
    const data = parseGeoJSON({
      type: "FeatureCollection",
      features: [
        feature("99998", "Künstlerstraße", "Eine Person", null, "Künstler"),
        feature("99999", "Politikerstraße", "Eine Person", null, "Politiker"),
      ],
    } as WFSGeoJSON);

    const filtered = filterFeatures(
      data,
      false,
      "gender",
      "all",
      ["kuenstler", "politiker"],
      "all",
      [],
      [],
    );

    expect(filtered.features.map((street) => street.properties.strIdent)).toEqual([
      "99998",
      "99999",
    ]);
  });
});
