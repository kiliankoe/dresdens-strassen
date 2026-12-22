import type {
  PlaceClassificationConfidence,
  PlaceClassificationMethod,
} from "./types";

export type AnimalGroup = "Vögel" | "Säugetiere";

export interface AnimalAnnotation {
  animal: string;
  group: AnimalGroup;
  classificationMethod: PlaceClassificationMethod;
  classificationConfidence: PlaceClassificationConfidence;
}

const STREET_NAME_INFERENCE = {
  classificationMethod: "street-name-inference",
  classificationConfidence: "medium",
} as const;

const ANIMAL_REFERENCES: Record<
  string,
  Omit<AnimalAnnotation, "classificationMethod" | "classificationConfidence">
> = {
  "00118": { animal: "Falke", group: "Vögel" },
  "04058": { animal: "Taube", group: "Vögel" },
  "04084": { animal: "Schwalbe", group: "Vögel" },
  "05176": { animal: "Fink", group: "Vögel" },
  "06063": { animal: "Wolf", group: "Säugetiere" },
  "09197": { animal: "Storch", group: "Vögel" },
  "10135": { animal: "Fink", group: "Vögel" },
  "14018": { animal: "Adler", group: "Vögel" },
  "14181": { animal: "Wolf", group: "Säugetiere" },
  "14374": { animal: "Fuchs", group: "Säugetiere" },
};

export const ANIMAL_BY_STREET_ID = Object.fromEntries(
  Object.entries(ANIMAL_REFERENCES).map(([streetId, reference]) => [
    streetId,
    { ...STREET_NAME_INFERENCE, ...reference },
  ]),
) as Record<string, AnimalAnnotation>;
