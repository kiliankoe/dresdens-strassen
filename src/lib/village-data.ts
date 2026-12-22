export interface VillageAnnotation {
  village: string;
  classificationMethod: "street-name-inference";
  classificationConfidence: "medium";
}

const STREET_NAME_INFERENCE = {
  classificationMethod: "street-name-inference",
  classificationConfidence: "medium",
} as const;

/**
 * Source: City of Dresden street-name WFS, layer cls:L1738 (NODEID=2228).
 * https://kommisdd.dresden.de/net3/public/ogcsl.ashx?NODEID=2228&Service=WFS&Request=GetFeature&TYPENAMES=cls:L1738&outputFormat=application/geo%2Bjson&SRSNAME=EPSG:4326
 * Local snapshot: data/streets.json; refreshed by .github/workflows/update-data.yml.
 * Keys come from `str_ident`, village names from `strasse` (e.g. Altgruna → Gruna).
 *
 * Manually selected direct Alt+locality names, excluding Altmarkt and adjectival
 * names such as Altenberger Straße. This is a street-name inference, not an
 * official village-centre classification or independently verified history.
 * Keep IDs on their own lines: the candidate-generation script reads these keys.
 */
const VILLAGE_REFERENCES: Record<
  string,
  Omit<VillageAnnotation, "classificationMethod" | "classificationConfidence">
> = {
  "01006": { village: "Mickten" },
  "01013": { village: "Übigau" },
  "01023": { village: "Kaditz" },
  "03023": { village: "Pieschen" },
  "03046": { village: "Trachau" },
  "04039": { village: "Wilschdorf" },
  "05204": { village: "Klotzsche" },
  "05307": { village: "Gomlitz" },
  "05311": { village: "Weixdorf" },
  "06422": { village: "Friedersdorf" },
  "07078": { village: "Rochwitz" },
  "07096": { village: "Wachwitz" },
  "07150": { village: "Söbrigen" },
  "08087": { village: "Striesen" },
  "09092": { village: "Seidnitz" },
  "09122": { village: "Tolkewitz" },
  "09140": { village: "Laubegast" },
  "09193": { village: "Kleinzschachwitz" },
  "09229": { village: "Sporbitz" },
  "09289": { village: "Gruna" },
  "10026": { village: "Strehlen" },
  "10085": { village: "Dobritz" },
  "10094": { village: "Leuben" },
  "10113": { village: "Reick" },
  "11042": { village: "Räcknitz" },
  "11064": { village: "Pestitz" },
  "11067": { village: "Kaitz" },
  "11071": { village: "Mockritz" },
  "11115": { village: "Leubnitz" },
  "11124": { village: "Gostritz" },
  "11146": { village: "Torna" },
  "11160": { village: "Nickern" },
  "11191": { village: "Lockwitz" },
  "12063": { village: "Plauen" },
  "12110": { village: "Coschütz" },
  "13023": { village: "Naußlitz" },
  "13055": { village: "Dölzschen" },
  "13081": { village: "Wölfnitz" },
  "13099": { village: "Gorbitz" },
  "13107": { village: "Roßthal" },
  "14049": { village: "Löbtau" },
  "14089": { village: "Briesnitz" },
  "14134": { village: "Cotta" },
  "14152": { village: "Leutewitz" },
  "14159": { village: "Burgstädtel" },
  "14160": { village: "Omsewitz" },
  "14173": { village: "Stetzsch" },
  "14413": { village: "Gompitz" },
  "14501": { village: "Podemus" },
  "14512": { village: "Mobschatz" },
};

export const VILLAGE_BY_STREET_ID = Object.fromEntries(
  Object.entries(VILLAGE_REFERENCES).map(([streetId, reference]) => [
    streetId,
    { ...STREET_NAME_INFERENCE, ...reference },
  ]),
) as Record<string, VillageAnnotation>;
