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
  "00223": { animal: "Hase", group: "Säugetiere" },
  "04034": { animal: "Elster", group: "Vögel" },
  "04043": { animal: "Amsel", group: "Vögel" },
  "04058": { animal: "Taube", group: "Vögel" },
  "04077": { animal: "Habicht", group: "Vögel" },
  "04084": { animal: "Schwalbe", group: "Vögel" },
  "05176": { animal: "Fink", group: "Vögel" },
  "05239": { animal: "Meise", group: "Vögel" },
  "05338": { animal: "Rotkehlchen", group: "Vögel" },
  "05345": { animal: "Zaunkönig", group: "Vögel" },
  "06063": { animal: "Wolf", group: "Säugetiere" },
  "06084": { animal: "Wolf", group: "Säugetiere" },
  "06097": { animal: "Hirsch", group: "Säugetiere" },
  "06114": { animal: "Eichhörnchen", group: "Säugetiere" },
  "06407": { animal: "Fuchs", group: "Säugetiere" },
  "06434": { animal: "Girlitz", group: "Vögel" },
  "06435": { animal: "Stieglitz", group: "Vögel" },
  "06436": { animal: "Gimpel", group: "Vögel" },
  "06437": { animal: "Kleiber", group: "Vögel" },
  "07045": { animal: "Amsel", group: "Vögel" },
  "07071": { animal: "Ziege", group: "Säugetiere" },
  "07091": { animal: "Kuckuck", group: "Vögel" },
  "07092": { animal: "Kuckuck", group: "Vögel" },
  "09197": { animal: "Storch", group: "Vögel" },
  "10132": { animal: "Goldammer", group: "Vögel" },
  "10134": { animal: "Wachtel", group: "Vögel" },
  "10135": { animal: "Fink", group: "Vögel" },
  "10136": { animal: "Drossel", group: "Vögel" },
  "10137": { animal: "Sperling", group: "Vögel" },
  "10140": { animal: "Zeisig", group: "Vögel" },
  "10141": { animal: "Meise", group: "Vögel" },
  "11154": { animal: "Elster", group: "Vögel" },
  "14018": { animal: "Adler", group: "Vögel" },
  "14181": { animal: "Wolf", group: "Säugetiere" },
  "14374": { animal: "Fuchs", group: "Säugetiere" },
  "14380": { animal: "Amsel", group: "Vögel" },
};

export const ANIMAL_BY_STREET_ID = Object.fromEntries(
  Object.entries(ANIMAL_REFERENCES).map(([streetId, reference]) => [
    streetId,
    { ...STREET_NAME_INFERENCE, ...reference },
  ]),
) as Record<string, AnimalAnnotation>;
