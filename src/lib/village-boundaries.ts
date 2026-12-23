import type { FeatureCollection, MultiPolygon, Polygon, Position } from "geojson";

export const VILLAGE_BOUNDARY_SOURCE_URL =
  "https://kommisdd.dresden.de/net4/public/ogcapi/collections/L356/items?limit=1000";
export const VILLAGE_BOUNDARY_SOURCE_PAGE =
  "https://kommisdd.dresden.de/net3/public/ogc.ashx?Service=Ikx&RenderHint=TargetHtml&NODEID=492&";
export const VILLAGE_BOUNDARY_MAP_URL =
  "https://stadtplan.dresden.de?TH=SPA_ERHALTGSATZ";
export const VILLAGE_BOUNDARY_ATTRIBUTION =
  "Landeshauptstadt Dresden, Amt für Stadtplanung und Mobilität – Erhaltungssatzungen; Datenlizenz Deutschland – Namensnennung – Version 2.0; bearbeitete Auswahl historischer Dorfkerne";
export const VILLAGE_BOUNDARY_LICENSE_URL =
  "https://www.govdata.de/dl-de/by-2-0";
export const VILLAGE_BOUNDARY_COLOR = "#0891b2";

export interface VillageBoundaryProperties {
  ordinanceId: string;
  /** Unmodified source name2, including composite names and source spelling. */
  name: string;
  villages: string[];
}

export type VillageBoundaryCollection = FeatureCollection<
  Polygon | MultiPolygon,
  VillageBoundaryProperties
> & {
  source: {
    url: string;
    page: string;
    attribution: string;
    license: string;
    licenseUrl: string;
    modifications: string;
    featureCount: number;
  };
};

/** Reviewed against L356 name2, not inferred from district-name substrings. */
const CURATED_AREAS: Record<string, { name: string; villages: string[] }> = {
  "H-01-01": { name: "Dorfkern Briesnitz", villages: ["Briesnitz"] },
  "H-01-03": { name: "Dorfkern Cotta", villages: ["Cotta"] },
  "H-01-04": { name: "Dorfkern Coschütz", villages: ["Coschütz"] },
  "H-01-05": { name: "Dorfkern Dobritz", villages: ["Dobritz"] },
  "H-01-06": { name: "Dorfkern Dölzschen", villages: ["Dölzschen"] },
  "H-01-07": { name: "Dorfkern Gorbitz", villages: ["Gorbitz"] },
  "H-01-08": { name: "Dorfkern Gostritz", villages: ["Gostritz"] },
  "H-01-11": { name: "Dorfkern Kaditz", villages: ["Kaditz"] },
  "H-01-12": { name: "Dorfkern Kaitz", villages: ["Kaitz"] },
  // Ordinance §1, no. 14 names Kleinpestitz and Altpestitz 1; retain the GIS spelling.
  "H-01-14": { name: "Dorfkern Kleinpestiz", villages: ["Pestitz"] },
  "H-01-15": { name: "Dorfkern Klotzsche", villages: ["Klotzsche"] },
  "H-01-16": { name: "Dorfkern Laubegast", villages: ["Laubegast"] },
  "H-01-17": { name: "Dorfkern Leuben", villages: ["Leuben"] },
  // L356 H-01-18 explicitly names Leubnitz-Neuostra; link to Altleubnitz's
  // existing "Leubnitz" annotation without shortening the source area name.
  "H-01-18": { name: "Dorfkern Leubnitz-Neuostra", villages: ["Leubnitz"] },
  // Ordinance §1, no. 19 names Leutewitz and Altleutewitz; retain the GIS spelling.
  "H-01-19": { name: "Dorfkern Leutwitz", villages: ["Leutewitz"] },
  "H-01-20": { name: "Dorfkern Löbtau", villages: ["Löbtau"] },
  "H-01-21": { name: "Dorfkern Lockwitz", villages: ["Lockwitz"] },
  "H-01-23": { name: "Dorfkern Mickten", villages: ["Mickten"] },
  "H-01-24": { name: "Dorfkern Mockritz", villages: ["Mockritz"] },
  "H-01-28": {
    name: "Dorfkern Omsewitz/Burgstädtel",
    villages: ["Omsewitz", "Burgstädtel"],
  },
  "H-01-29": { name: "Dorfkern Pieschen", villages: ["Pieschen"] },
  "H-01-30": { name: "Dorfkern Plauen", villages: ["Plauen"] },
  "H-01-32": { name: "Dorfkern Reick", villages: ["Reick"] },
  "H-01-33": { name: "Dorfkern Rochwitz", villages: ["Rochwitz"] },
  "H-01-34": { name: "Dorfkerne Roßthal", villages: ["Roßthal"] },
  "H-01-35": { name: "Dorfkern Seidnitz", villages: ["Seidnitz"] },
  "H-01-36": { name: "Dorfkern Söbrigen", villages: ["Söbrigen"] },
  "H-01-37": { name: "Dorfkern Sporbitz", villages: ["Sporbitz"] },
  "H-01-38": { name: "Dorfkern Stetzsch", villages: ["Stetzsch"] },
  "H-01-39": { name: "Dorfkern Strehlen", villages: ["Strehlen"] },
  "H-01-40": { name: "Dorfkern Tolkewitz", villages: ["Tolkewitz"] },
  "H-01-41": { name: "Dorfkern Trachau", villages: ["Trachau"] },
  "H-01-42": { name: "Dorfkern Wachwitz", villages: ["Wachwitz"] },
  "H-01-43": { name: "Dorfkern Wilschdorf", villages: ["Wilschdorf"] },
  "H-25": { name: "Dorfkern Podemus", villages: ["Podemus"] },
};

export const PROTECTED_VILLAGE_NAMES: ReadonlySet<string> = new Set(
  Object.values(CURATED_AREAS).flatMap((area) => area.villages),
);

export function getVillageBoundarySourceUrl(ordinanceId: string): string {
  const url = new URL(VILLAGE_BOUNDARY_SOURCE_URL);
  url.search = new URLSearchParams({
    filter: `verf_nr==${JSON.stringify(ordinanceId)}`,
  }).toString();
  return url.toString();
}

export function getVillageBoundaryMapUrl(streetName: string): string {
  const url = new URL(VILLAGE_BOUNDARY_MAP_URL);
  url.searchParams.set("STRASSE", streetName);
  return url.toString();
}

export function getVillageBoundaryAreas(village: string): VillageBoundaryProperties[] {
  return Object.entries(CURATED_AREAS)
    .filter(([, area]) => area.villages.includes(village))
    .map(([ordinanceId, area]) => ({
      ordinanceId,
      name: area.name,
      villages: [...area.villages],
    }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPosition(value: unknown): value is Position {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    value.every(
      (coordinate) => typeof coordinate === "number" && Number.isFinite(coordinate),
    ) &&
    Math.abs(value[0]) <= 180 &&
    Math.abs(value[1]) <= 90
  );
}

function isRing(value: unknown): value is Position[] {
  if (!Array.isArray(value) || value.length < 4 || !value.every(isPosition)) {
    return false;
  }
  const first = value[0];
  const last = value[value.length - 1];
  return (
    first.length === last.length &&
    first.every((coordinate, i) => coordinate === last[i])
  );
}

function isPolygonCoordinates(value: unknown): value is Position[][] {
  return Array.isArray(value) && value.length > 0 && value.every(isRing);
}

function prepareGeometry(value: unknown, context: string): Polygon | MultiPolygon {
  if (isRecord(value)) {
    if (value.type === "Polygon" && isPolygonCoordinates(value.coordinates)) {
      return { type: "Polygon", coordinates: value.coordinates };
    }
    if (
      value.type === "MultiPolygon" &&
      Array.isArray(value.coordinates) &&
      value.coordinates.length > 0 &&
      value.coordinates.every(isPolygonCoordinates)
    ) {
      return { type: "MultiPolygon", coordinates: value.coordinates };
    }
  }
  throw new Error(`Invalid Polygon/MultiPolygon geometry: ${context}`);
}

/** Validate a complete OGC API page before selecting the reviewed ordinances. */
export function prepareVillageBoundaries(
  input: unknown,
): VillageBoundaryCollection {
  if (
    !isRecord(input) ||
    input.type !== "FeatureCollection" ||
    !Array.isArray(input.features)
  ) {
    throw new Error("Expected a source FeatureCollection");
  }
  if (
    !Number.isInteger(input.numberReturned) ||
    input.numberReturned !== input.features.length ||
    (input.numberMatched !== undefined && input.numberMatched !== input.features.length)
  ) {
    throw new Error(
      "Incomplete source page: numberReturned/numberMatched does not match features",
    );
  }
  if (input.links !== undefined) {
    if (
      !Array.isArray(input.links) ||
      !input.links.every(
        (link) =>
          isRecord(link) &&
          typeof link.rel === "string" &&
          typeof link.href === "string",
      )
    ) {
      throw new Error("Invalid source pagination links");
    }
    if (input.links.some((link) => link.rel === "next")) {
      throw new Error(
        "Incomplete source page: next link present; increase the fetch limit",
      );
    }
  }

  const features: VillageBoundaryCollection["features"] = [];
  const seen = new Set<string>();
  for (const [index, feature] of input.features.entries()) {
    if (
      !isRecord(feature) ||
      feature.type !== "Feature" ||
      !isRecord(feature.properties)
    ) {
      throw new Error(`Invalid source feature/properties at index ${index}`);
    }
    const properties = feature.properties;
    for (const key of ["verf_nr", "schluessel", "name1", "name2", "plan_stand"]) {
      if (typeof properties[key] !== "string" || !properties[key].trim()) {
        throw new Error(`Invalid source property ${key} at index ${index}`);
      }
    }
    const ordinanceId = properties.verf_nr as string;
    const geometry = prepareGeometry(feature.geometry, ordinanceId);
    if (!Object.hasOwn(CURATED_AREAS, ordinanceId)) continue;
    if (seen.has(ordinanceId)) {
      throw new Error(`Duplicate curated ordinance: ${ordinanceId}`);
    }
    seen.add(ordinanceId);
    const curated = CURATED_AREAS[ordinanceId];
    if (
      properties.schluessel !== ordinanceId ||
      properties.name2 !== curated.name ||
      properties.plan_stand !== "In Kraft getreten"
    ) {
      throw new Error(`Curated source properties changed: ${ordinanceId}`);
    }
    features.push({
      type: "Feature",
      properties: {
        ordinanceId,
        name: properties.name2,
        villages: [...curated.villages],
      },
      geometry,
    });
  }
  const missing = Object.keys(CURATED_AREAS).filter((id) => !seen.has(id));
  if (missing.length) {
    throw new Error(`Missing curated ordinances: ${missing.join(", ")}`);
  }
  features.sort((a, b) => {
    if (a.properties.ordinanceId === b.properties.ordinanceId) return 0;
    return a.properties.ordinanceId < b.properties.ordinanceId ? -1 : 1;
  });

  return {
    type: "FeatureCollection",
    source: {
      url: VILLAGE_BOUNDARY_SOURCE_URL,
      page: VILLAGE_BOUNDARY_SOURCE_PAGE,
      attribution: VILLAGE_BOUNDARY_ATTRIBUTION,
      license: "dl-de/by-2-0",
      licenseUrl: VILLAGE_BOUNDARY_LICENSE_URL,
      modifications:
        "Curated village-centre selection; properties normalized; original geometry coordinates preserved.",
      featureCount: input.features.length,
    },
    features,
  };
}
