import type { StreetCategory } from "./types";

interface PersonAnnotation {
  person: string;
  description: string;
  isFemale: boolean;
  category: StreetCategory;
  birthYear?: string;
  deathYear?: string;
  sourceUrl: string;
}

const augustusweg: PersonAnnotation = {
  person: "Kurfürst August oder August der Starke",
  description: "Für den historischen Augustusweg kommen laut Stadtwiki zwei sächsische Kurfürsten als Namensgeber infrage. Eine eindeutige Zuordnung fehlt.",
  isFemale: false,
  category: "adel",
  sourceUrl: "https://www.stadtwikidd.de/wiki/Augustusweg",
};

export const PERSON_BY_STREET_ID: Readonly<Partial<Record<string, PersonAnnotation>>> = {
  "03124": augustusweg,
  "05167": augustusweg,
  "06141": {
    person: "Alexander (Namensgeber nicht eindeutig geklärt)",
    description: "Als Namensgeber werden Zar Alexander I., Alexander von Olsufieff, Alexander Graff und Alexander Wollner (auch Wollmer) genannt.",
    isFemale: false,
    category: "andere",
    sourceUrl: "https://www.stadtwikidd.de/wiki/Alexanderstra%C3%9Fe",
  },
  "14307": {
    person: "Albrecht der Beherzte",
    description: "Herzog von Sachsen und Begründer der albertinischen Linie der Wettiner. Die Straße hieß früher Albrechtstraße.",
    isFemale: false,
    category: "adel",
    birthYear: "1443",
    deathYear: "1500",
    sourceUrl: "https://www.dresdner-stadtteile.info/West/Cossebaude/Strassen_Cossebaude/strassen_cossebaude.html",
  },
};
