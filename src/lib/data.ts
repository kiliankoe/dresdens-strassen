import type {
  FeatureCollection,
  LineString,
  MultiLineString,
} from "geojson";
import { ANIMAL_BY_STREET_ID } from "./animal-data";
import { PERSON_BY_STREET_ID } from "./person-data";
import { PLACE_BY_STREET_ID } from "./place-data";
import { PLANT_BY_STREET_ID } from "./plant-data";
import { getThemeGroupColor, THEME_BY_STREET_ID } from "./theme-data";
import { VILLAGE_BY_STREET_ID } from "./village-data";
import { COLORS, ERA_COLORS, ERA_LABELS, getPlaceGroupColor, isThemeView, THEME_VIEW_LABELS } from "./types";
import { getStadtwikiGroup, STADTWIKI_GROUPS } from "./street-links";
import type {
  HistoricalEra,
  StreetCategory,
  PersonGender,
  StreetFeature,
  StreetProperties,
  ViewMode,
} from "./types";

export interface WFSFeatureProperties {
  str_ident: string;
  strasse: string;
  strasse_kurz: string;
  person: string | null;
  zusatz: string | null;
  geb: string | null;
  gest: string | null;
  weiblich: string | null;
}

const CATEGORY_PATTERNS: Record<StreetCategory, RegExp> = {
  kuenstler: /maler|bildhauer|grafik|künstler|architekt|schauspieler/i,
  schriftsteller: /dichter|schriftsteller|autor|journalist|literat/i,
  wissenschaftler:
    /professor|physiker|chemiker|wissenschaft|forscher|gelehrter|arzt|ärztin|medizin|botaniker|historiker/i,
  politiker: /politiker|minister|bürgermeister|staatsmann|stadtverordnet/i,
  musiker:
    /komponist|sänger|musik|kapellmeister|dirigent|pianist|sopranist|organist/i,
  adel: /könig|herzog|kurfürst|prinz|gemahlin|fürst/i,
  paedagoge: /pädagog|lehrer|erzieher|schulrat/i,
  antifaschist: /antifaschist|widerstandskämpfer|Gegner des Naziregimes/i,
  andere: /.*/,
};

function categorizeStreet(zusatz: string | null): StreetCategory | null {
  if (!zusatz) return null;

  for (const [category, pattern] of Object.entries(CATEGORY_PATTERNS)) {
    if (category === "andere") continue;
    if (pattern.test(zusatz)) {
      return category as StreetCategory;
    }
  }
  return "andere";
}

function parseYear(yearStr: string | null): string | null {
  if (!yearStr) return null;
  const match = yearStr.match(/\d{4}/);
  return match ? match[0] : null;
}

function parseDeathNote(deathStr: string | null): string | null {
  if (!deathStr) return null;
  // Remove the leading "+ " or "† " and the year, keep the rest
  const withoutPrefix = deathStr.replace(/^[+†]\s*/, "");
  const withoutYear = withoutPrefix.replace(/\d{4}\s*/, "").trim();
  return withoutYear || null;
}

export function classifyEra(deathYear: string | null): HistoricalEra {
  if (!deathYear) return "unknown";
  const year = parseInt(deathYear, 10);
  if (isNaN(year)) return "unknown";

  if (year < 1500) return "medieval";
  if (year < 1600) return "century16";
  if (year < 1700) return "century17";
  if (year < 1800) return "century18";
  if (year < 1871) return "preUnification";
  if (year < 1919) return "wilhelmine";
  if (year < 1933) return "weimar";
  if (year < 1946) return "thirdReich";
  if (year < 1990) return "gdr";
  return "postReunification";
}

interface WFSGeometry {
  type: string;
  coordinates: number[][] | number[][][];
}

interface WFSFeature {
  type: string;
  geometry: WFSGeometry;
  properties: WFSFeatureProperties;
}

export interface WFSGeoJSON {
  type: string;
  features: WFSFeature[];
}

export function parseGeoJSON(
  geojson: WFSGeoJSON,
): FeatureCollection<LineString | MultiLineString, StreetProperties> {
  const features: StreetFeature[] = geojson.features.map((feature) => {
    const raw = feature.properties;
    const personAnnotation = raw.person?.trim() ? undefined : PERSON_BY_STREET_ID[raw.str_ident];
    const person = personAnnotation?.person ?? (raw.person?.trim() ? raw.person : null);
    const deathYear = personAnnotation ? personAnnotation.deathYear ?? null : parseYear(raw.gest);
    const place = PLACE_BY_STREET_ID[raw.str_ident];
    const animal = ANIMAL_BY_STREET_ID[raw.str_ident];
    const plant = PLANT_BY_STREET_ID[raw.str_ident];
    const village = VILLAGE_BY_STREET_ID[raw.str_ident];
    const theme = THEME_BY_STREET_ID[raw.str_ident];

    // Explicitly recreate geometry to ensure proper structure
    const geometry: LineString | MultiLineString =
      feature.geometry.type === "MultiLineString"
        ? {
            type: "MultiLineString" as const,
            coordinates: feature.geometry.coordinates as number[][][],
          }
        : {
            type: "LineString" as const,
            coordinates: feature.geometry.coordinates as number[][],
          };

    const parsed: StreetFeature = {
      type: "Feature",
      geometry,
      properties: {
        strIdent: raw.str_ident,
        name: raw.strasse,
        nameShort: raw.strasse_kurz,
        routeCode: getRouteCode(raw.strasse, raw.str_ident) ?? null,
        taxonomyColor: COLORS.neutral,
        stadtwikiGroup: getStadtwikiGroup(raw.strasse),
        person,
        personSourceUrl: personAnnotation?.sourceUrl ?? null,
        description: personAnnotation?.description ?? (raw.zusatz || null),
        birthYear: personAnnotation ? personAnnotation.birthYear ?? null : parseYear(raw.geb),
        deathYear,
        deathNote: personAnnotation ? null : parseDeathNote(raw.gest),
        isFemale: personAnnotation?.isFemale ?? (person ? raw.weiblich === "ja" : null),
        category: personAnnotation?.category ?? (person ? categorizeStreet(raw.zusatz) : null),
        era: person ? classifyEra(deathYear) : null,
        placeName: place?.place ?? null,
        placeGroup: place?.group ?? null,
        placeKind: place?.kind ?? null,
        placeClassificationMethod: place?.classificationMethod ?? null,
        placeClassificationConfidence: place?.classificationConfidence ?? null,
        placeEvidence: place?.evidence ?? null,
        animal: animal?.animal ?? null,
        animalGroup: animal?.group ?? null,
        animalClassificationMethod: animal?.classificationMethod ?? null,
        animalClassificationConfidence: animal?.classificationConfidence ?? null,
        plant: plant?.plant ?? null,
        plantGroup: plant?.group ?? null,
        plantClassificationMethod: plant?.classificationMethod ?? null,
        plantClassificationConfidence: plant?.classificationConfidence ?? null,
        natureGroup: animal?.group ?? plant?.group ?? null,
        villageName: village?.village ?? null,
        villageClassificationMethod: village?.classificationMethod ?? null,
        villageClassificationConfidence: village?.classificationConfidence ?? null,
        themeView: theme?.view ?? null,
        themeGroup: theme?.group ?? null,
        themeSubject: theme?.subject ?? null,
        themeClassificationMethod: theme?.classificationMethod ?? null,
        themeClassificationConfidence: theme?.classificationConfidence ?? null,
      },
    };
    parsed.properties.taxonomyColor = getStreetTaxonomy(parsed.properties).color;
    return parsed;
  });

  return { type: "FeatureCollection", features };
}

const DESCRIPTIVE_LOCATION_NAME =
  /^(am|an (der|dem|den)|auf (der|dem|den)|bei(m| (der|dem|den))?|im|in (der|dem|den)|zum|zur|hinter( (der|dem|den))?|vor( (der|dem|den))?|über( (der|dem|den))?|unter( (der|dem|den))?|zwischen|gegenüber|entlang|durch)(\s|$)/i;

const TRAM_TRACK_CODE = "Straba-Gleis";
const PARK_ROUTE_CODE = "Großer Garten";
// Park paths from the city directory, plus Tiergartenstraße along the park edge.
const GROSSER_GARTEN_ROUTE_IDS = new Set([
  "10006", // Hauptallee
  "10007", // Tiergartenstraße
  "10019", // Querallee
  "10020", // Fürstenallee
  "10303", // Herkulesallee
  "10304", // Südallee
  "10309", // Friedrich-Bouché-Weg
  "10310", // Georg-Starcke-Weg
]);
const NAMED_BRIDGES = new Set([
  "Albertbrücke", "Augustusbrücke", "Carolabrücke", "Flügelwegbrücke",
  "Kleine Marienbrücke", "Löbtauer Brücke", "Loschwitzer Brücke", "Marienbrücke",
  "Niederwarthaer Brücke", "Nossener Brücke", "Waldschlößchenbrücke",
]);
export const ROUTE_COLORS = {
  BL: "#7656c5",
  ÖFW: "#278147",
  BAB: "#d05a18",
  ÖW: "#0f8389",
  ÖRW: "#326ad1",
  WW: "#97711a",
  [TRAM_TRACK_CODE]: "#c2458b",
  Bergbahnen: "#a74539",
  Brücken: "#586b27",
  [PARK_ROUTE_CODE]: "#647d32",
};
export const ROUTE_CODES = Object.keys(ROUTE_COLORS);

export function getRouteCode(name: string, streetId?: string): string | undefined {
  if (streetId && GROSSER_GARTEN_ROUTE_IDS.has(streetId)) return PARK_ROUTE_CODE;
  if (name.toLowerCase().startsWith(`${TRAM_TRACK_CODE.toLowerCase()}-`)) {
    return TRAM_TRACK_CODE;
  }
  if (/^(?:Schwebebahn|Standseilbahn)(?:\s|$)/iu.test(name)) return "Bergbahnen";
  if (NAMED_BRIDGES.has(name)) return "Brücken";
  return /^(BL|ÖFW|BAB|ÖW|ÖRW|WW)(?=\s|\d|$)/iu.exec(name)?.[1].toUpperCase();
}

interface StreetTaxonomy {
  view: ViewMode;
  taxonomy: string;
  category: string;
  color: string;
}

export function listStreetTaxonomies(street: StreetProperties, viewMode: ViewMode = "all"): StreetTaxonomy[] {
  const groups: StreetTaxonomy[] = [];
  if (street.routeCode) {
    groups.push({ view: "routes", taxonomy: "Verkehrswege", category: street.routeCode,
      color: ROUTE_COLORS[street.routeCode as keyof typeof ROUTE_COLORS] });
  }
  if (street.villageName) {
    groups.push({ view: "villages", taxonomy: "Alte Dorfkerne", category: street.villageName,
      color: getPlaceGroupColor("Alte Dorfkerne") });
  }
  if (street.person) {
    groups.push({ view: "gender", taxonomy: "Personen", category: street.isFemale ? "Weiblich" : "Männlich",
      color: street.isFemale ? COLORS.female : COLORS.male });
    if (street.era && street.era !== "unknown") {
      groups.push({ view: "era", taxonomy: "Epoche", category: ERA_LABELS[street.era], color: ERA_COLORS[street.era] });
    }
  }
  if (street.themeView && street.themeGroup) {
    groups.push({ view: street.themeView, taxonomy: THEME_VIEW_LABELS[street.themeView], category: street.themeGroup,
      color: getThemeGroupColor(street.themeGroup) });
  }
  if (street.natureGroup) {
    groups.push({ view: "nature", taxonomy: "Tiere & Pflanzen", category: street.natureGroup,
      color: getPlaceGroupColor(street.natureGroup) });
  }
  if (street.placeGroup && street.placeKind) {
    const foreign = street.placeKind === "country";
    groups.push({ view: foreign ? "foreign" : "germany", taxonomy: foreign ? "Europa" : "Deutschland",
      category: street.placeGroup, color: getPlaceGroupColor(street.placeGroup) });
  }
  if (viewMode === "unclassified" && isUnclassifiedStreet(street)) {
    const { label, color } = STADTWIKI_GROUPS[street.stadtwikiGroup];
    return [{ view: "unclassified", taxonomy: "Unklassifiziert", category: label, color }];
  }
  if (groups.length === 0) {
    return [{ view: "unclassified", taxonomy: "Unklassifiziert", category: "Ohne Zuordnung", color: COLORS.neutral }];
  }
  const activeIndex = groups.findIndex(({ view }) => view === viewMode);
  if (activeIndex > 0) groups.unshift(...groups.splice(activeIndex, 1));
  return groups;
}

export function getStreetTaxonomy(street: StreetProperties, viewMode: ViewMode = "all"): StreetTaxonomy {
  return listStreetTaxonomies(street, viewMode)[0];
}

export function isUnclassifiedStreet(street: StreetProperties): boolean {
  return (
    !street.person &&
    !street.placeGroup &&
    !street.animal &&
    !street.plant &&
    !street.villageName &&
    !street.themeGroup &&
    !street.routeCode &&
    !DESCRIPTIVE_LOCATION_NAME.test(street.name)
  );
}

export function listStreets(features: readonly StreetFeature[]): StreetProperties[] {
  const byId = new Map<string, StreetProperties>();
  for (const { properties } of features) {
    if (!byId.has(properties.strIdent)) byId.set(properties.strIdent, properties);
  }
  return [...byId.values()].sort(
    (first, second) =>
      first.name.localeCompare(second.name, "de") ||
      first.strIdent.localeCompare(second.strIdent),
  );
}

export function filterFeatures(
  data: FeatureCollection<LineString | MultiLineString, StreetProperties>,
  showAllStreets: boolean,
  viewMode: ViewMode,
  genderFilter: PersonGender | "all",
  categoryFilters: StreetCategory[],
  eraFilter: HistoricalEra | "all",
  placeFilters: string[],
  natureFilters: string[] = [],
  themeFilters: string[] = [],
  routeFilters: string[] = [],
  stadtwikiFilters: string[] = [],
): FeatureCollection<LineString | MultiLineString, StreetProperties> {
  if (viewMode === "all") return data;

  const filtered = data.features.filter((feature) => {
    const {
      person,
      isFemale,
      category,
      era,
      placeGroup,
      placeKind,
      natureGroup,
      themeView,
      themeGroup,
    } = feature.properties;

    if (viewMode === "germany" || viewMode === "foreign") {
      const isInActivePlaceTaxonomy =
        viewMode === "germany"
          ? placeKind === "bundesland" || placeKind === "city"
          : placeKind === "country";

      if (!showAllStreets && !isInActivePlaceTaxonomy) return false;
      if (
        isInActivePlaceTaxonomy &&
        placeFilters.length > 0 &&
        !placeFilters.includes(placeGroup ?? "")
      ) {
        return false;
      }
      return true;
    }

    if (viewMode === "nature") {
      if (!natureGroup) return false;
      if (natureFilters.length > 0 && !natureFilters.includes(natureGroup)) {
        return false;
      }
      return true;
    }

    if (isThemeView(viewMode)) {
      if (themeView !== viewMode || !themeGroup) return false;
      return themeFilters.length === 0 || themeFilters.includes(themeGroup);
    }

    if (viewMode === "villages") {
      return Boolean(feature.properties.villageName);
    }

    if (viewMode === "routes") {
      const { routeCode } = feature.properties;
      return routeCode !== null && (routeFilters.length === 0 || routeFilters.includes(routeCode));
    }

    if (viewMode === "unclassified") {
      return isUnclassifiedStreet(feature.properties) &&
        (stadtwikiFilters.length === 0 || stadtwikiFilters.includes(feature.properties.stadtwikiGroup));
    }

    if (!showAllStreets && !person) return false;

    if (person) {
      if (genderFilter === "female" && isFemale !== true) return false;
      if (genderFilter === "male" && isFemale !== false) return false;
      if (categoryFilters.length > 0 && !categoryFilters.includes(category!)) {
        return false;
      }
      if (eraFilter !== "all" && era !== eraFilter) return false;
    }

    return true;
  });

  return {
    type: "FeatureCollection",
    features: filtered,
  };
}
