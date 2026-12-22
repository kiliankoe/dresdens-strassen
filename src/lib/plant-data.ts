import type {
  PlaceClassificationConfidence,
  PlaceClassificationMethod,
} from "./types";

export type PlantGroup = "Bäume & Sträucher" | "Blumen & andere Pflanzen";

export interface PlantAnnotation {
  plant: string;
  group: PlantGroup;
  classificationMethod: PlaceClassificationMethod;
  classificationConfidence: PlaceClassificationConfidence;
}

const STREET_NAME_INFERENCE = {
  classificationMethod: "street-name-inference",
  classificationConfidence: "medium",
} as const;

const TREES_AND_SHRUBS: PlantGroup = "Bäume & Sträucher";
const FLOWERS_AND_OTHER_PLANTS: PlantGroup = "Blumen & andere Pflanzen";

const PLANT_REFERENCES: Record<
  string,
  Omit<PlantAnnotation, "classificationMethod" | "classificationConfidence">
> = {
  "00097": { plant: "Linde", group: TREES_AND_SHRUBS },
  "00126": { plant: "Rose", group: FLOWERS_AND_OTHER_PLANTS },
  "05016": { plant: "Esche", group: TREES_AND_SHRUBS },
  "05018": { plant: "Ahorn", group: TREES_AND_SHRUBS },
  "05028": { plant: "Erle", group: TREES_AND_SHRUBS },
  "05032": { plant: "Kiefer", group: TREES_AND_SHRUBS },
  "05034": { plant: "Buche", group: TREES_AND_SHRUBS },
  "05050": { plant: "Pappel", group: TREES_AND_SHRUBS },
  "05056": { plant: "Erle", group: TREES_AND_SHRUBS },
  "05066": { plant: "Kiefer", group: TREES_AND_SHRUBS },
  "05067": { plant: "Birke", group: TREES_AND_SHRUBS },
  "05069": { plant: "Erle", group: TREES_AND_SHRUBS },
  "05128": { plant: "Linde", group: TREES_AND_SHRUBS },
  "06308": { plant: "Farn", group: FLOWERS_AND_OTHER_PLANTS },
  "06313": { plant: "Rose", group: FLOWERS_AND_OTHER_PLANTS },
  "06316": { plant: "Weide", group: TREES_AND_SHRUBS },
  "06334": { plant: "Weide", group: TREES_AND_SHRUBS },
  "06531": { plant: "Kiefer", group: TREES_AND_SHRUBS },
  "07014": { plant: "Veilchen", group: FLOWERS_AND_OTHER_PLANTS },
  "07339": { plant: "Ahorn", group: TREES_AND_SHRUBS },
  "07352": { plant: "Linde", group: TREES_AND_SHRUBS },
  "07431": { plant: "Ahorn", group: TREES_AND_SHRUBS },
  "07445": { plant: "Birke", group: TREES_AND_SHRUBS },
  "07446": { plant: "Eberesche", group: TREES_AND_SHRUBS },
  "07449": { plant: "Hainbuche", group: TREES_AND_SHRUBS },
  "07451": { plant: "Kiefer", group: TREES_AND_SHRUBS },
  "09168": { plant: "Kastanie", group: TREES_AND_SHRUBS },
  "10166": { plant: "Wacholder", group: TREES_AND_SHRUBS },
  "10209": { plant: "Rose", group: FLOWERS_AND_OTHER_PLANTS },
  "10210": { plant: "Nelke", group: FLOWERS_AND_OTHER_PLANTS },
  "10212": { plant: "Veilchen", group: FLOWERS_AND_OTHER_PLANTS },
  "10344": { plant: "Seerose", group: FLOWERS_AND_OTHER_PLANTS },
  "13090": { plant: "Flieder", group: TREES_AND_SHRUBS },
  "13135": { plant: "Linde", group: TREES_AND_SHRUBS },
  "13136": { plant: "Kastanie", group: TREES_AND_SHRUBS },
  "14099": { plant: "Linde", group: TREES_AND_SHRUBS },
  "14154": { plant: "Nelke", group: FLOWERS_AND_OTHER_PLANTS },
  "14155": { plant: "Tulpe", group: FLOWERS_AND_OTHER_PLANTS },
  "14228": { plant: "Hainbuche", group: TREES_AND_SHRUBS },
  "14229": { plant: "Birke", group: TREES_AND_SHRUBS },
  "14235": { plant: "Eberesche", group: TREES_AND_SHRUBS },
  "14236": { plant: "Weide", group: TREES_AND_SHRUBS },
  "14356": { plant: "Rose", group: FLOWERS_AND_OTHER_PLANTS },
};

export const PLANT_BY_STREET_ID = Object.fromEntries(
  Object.entries(PLANT_REFERENCES).map(([streetId, reference]) => [
    streetId,
    { ...STREET_NAME_INFERENCE, ...reference },
  ]),
) as Record<string, PlantAnnotation>;
