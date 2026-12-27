import type { Feature, LineString, MultiLineString } from "geojson";

export interface StreetProperties {
  strIdent: string;
  name: string;
  nameShort: string;
  routeCode: string | null;
  taxonomyColor: string;
  stadtwikiGroup: StadtwikiGroup;
  person: string | null;
  personSourceUrl: string | null;
  description: string | null;
  birthYear: string | null;
  deathYear: string | null;
  deathNote: string | null;
  isFemale: boolean | null;
  category: StreetCategory | null;
  era: HistoricalEra | null;
  placeName: string | null;
  placeGroup: string | null;
  placeKind: "bundesland" | "country" | "city" | null;
  placeClassificationMethod: PlaceClassificationMethod | null;
  placeClassificationConfidence: PlaceClassificationConfidence | null;
  placeEvidence: PlaceEvidence | null;
  animal: string | null;
  animalGroup: string | null;
  animalClassificationMethod: PlaceClassificationMethod | null;
  animalClassificationConfidence: PlaceClassificationConfidence | null;
  plant: string | null;
  plantGroup: string | null;
  plantClassificationMethod: PlaceClassificationMethod | null;
  plantClassificationConfidence: PlaceClassificationConfidence | null;
  natureGroup: string | null;
  villageName: string | null;
  villageClassificationMethod: PlaceClassificationMethod | null;
  villageClassificationConfidence: PlaceClassificationConfidence | null;
  themeView: ThemeViewMode | null;
  themeGroup: string | null;
  themeSubject: string | null;
  themeClassificationMethod: PlaceClassificationMethod | null;
  themeClassificationConfidence: PlaceClassificationConfidence | null;
}

export type StreetFeature = Feature<
  LineString | MultiLineString,
  StreetProperties
>;

export type StreetCategory =
  | "kuenstler"
  | "schriftsteller"
  | "wissenschaftler"
  | "politiker"
  | "musiker"
  | "adel"
  | "paedagoge"
  | "antifaschist"
  | "andere";

export type ViewMode =
  | "all"
  | "gender"
  | "era"
  | "germany"
  | "foreign"
  | "nature"
  | "landmarks"
  | "history"
  | "villages"
  | "routes"
  | "unclassified";

export type ThemeViewMode = Extract<ViewMode, "landmarks" | "history">;

export const THEME_VIEW_LABELS: Record<ThemeViewMode, string> = {
  landmarks: "Landschaft & Wahrzeichen",
  history: "Stadtgeschichte",
};

export function isThemeView(viewMode: ViewMode): viewMode is ThemeViewMode {
  return viewMode === "landmarks" || viewMode === "history";
}

export interface PlaceEvidenceSource {
  title: string;
  url: string;
  note: string;
}

export interface PlaceEvidence {
  assessment: "documented" | "inference";

  sources: PlaceEvidenceSource[];
}

export type PlaceClassificationMethod =
  | "street-name-inference"
  | "source-backed"
  | "official-record";

export type PlaceClassificationConfidence = "medium" | "high";

export const PLACE_CLASSIFICATION_METHOD_LABELS: Record<
  PlaceClassificationMethod,
  string
> = {
  "street-name-inference": "Aus Straßenname abgeleitet",
  "source-backed": "Durch Quelle belegt",
  "official-record": "Durch offizielle Quelle belegt",
};


export type HistoricalEra =
  | "medieval"
  | "century16"
  | "century17"
  | "century18"
  | "preUnification"
  | "wilhelmine"
  | "weimar"
  | "thirdReich"
  | "gdr"
  | "postReunification"
  | "unknown";

export const CATEGORY_LABELS: Record<StreetCategory, string> = {
  kuenstler: "Künstler:innen",
  schriftsteller: "Schriftsteller:innen",
  wissenschaftler: "Wissenschaftler:innen",
  politiker: "Politiker:innen",
  musiker: "Musiker:innen",
  adel: "Adel",
  paedagoge: "Pädagog:innen",
  antifaschist: "Antifaschist:innen",
  andere: "Andere",
};

export const ERA_LABELS: Record<HistoricalEra, string> = {
  medieval: "Mittelalter",
  century16: "16. Jahrhundert",
  century17: "17. Jahrhundert",
  century18: "18. Jahrhundert",
  preUnification: "1800-1870",
  wilhelmine: "Kaiserzeit (1871-1918)",
  weimar: "Weimarer Rep. (1919-1932)",
  thirdReich: "NS-Zeit (1933-1945)",
  gdr: "DDR (1946-1989)",
  postReunification: "Nach 1990",
  unknown: "Unbekannt",
};

export const ERA_COLORS: Record<HistoricalEra, string> = {
  medieval: "#1e3a5f",
  century16: "#2563eb",
  century17: "#0891b2",
  century18: "#059669",
  preUnification: "#65a30d",
  wilhelmine: "#ca8a04",
  weimar: "#ea580c",
  thirdReich: "#dc2626",
  gdr: "#be185d",
  postReunification: "#7c3aed",
  unknown: "#9ca3af",
};

export const ERA_ORDER: HistoricalEra[] = [
  "medieval",
  "century16",
  "century17",
  "century18",
  "preUnification",
  "wilhelmine",
  "weimar",
  "thirdReich",
  "gdr",
  "postReunification",
  "unknown",
];

export const COLORS = {
  female: "#7C3AED",
  male: "#D97706",
  neutral: "#6B7280",
  highlight: "#DC2626",
} as const;

const PLACE_COLORS = [
  "#2563eb",
  "#dc2626",
  "#059669",
  "#ca8a04",
  "#7c3aed",
  "#0891b2",
  "#ea580c",
  "#be185d",
] as const;

export function getPlaceGroupColor(group: string): string {
  let hash = 0;
  for (const character of group) {
    hash = (hash * 31 + character.charCodeAt(0)) | 0;
  }
  return PLACE_COLORS[Math.abs(hash) % PLACE_COLORS.length];
}

export type PersonGender = "female" | "male";
export type StadtwikiGroup = "found" | "missing" | "unknown";

export interface FilterState {
  showAllStreets: boolean;
  viewMode: ViewMode;
  genderFilter: PersonGender | "all";
  categoryFilters: StreetCategory[];
  eraFilter: HistoricalEra | "all";
  placeFilters: string[];
  natureFilters: string[];
  themeFilters: string[];
  routeFilters: string[];
  stadtwikiFilters: string[];
}
