import type {
  PlaceClassificationConfidence,
  PlaceClassificationMethod,
  PlaceEvidenceSource,
  ThemeViewMode,
} from "./types";
import { getPlaceGroupColor } from "./types";

export type ThemeView = ThemeViewMode;

export type LandmarkGroup =
  | "Berge & Felsen"
  | "Gebirge"
  | "Gewässer & Täler"
  | "Bauwerke & Anlagen";

export type HistoryGroup =
  | "Berufe & Handwerk"
  | "Kirche & Religion"
  | "Bergbau"
  | "Mythen, Sagen & Werke"
  | "Ereignisse & Ideale"
  | "Völker";

// Explicit colors: the hashed place palette collides within these views.
const THEME_GROUP_COLORS: Record<LandmarkGroup | HistoryGroup, string> = {
  "Berge & Felsen": "#ca8a04",
  Gebirge: "#7c3aed",
  "Gewässer & Täler": "#2563eb",
  "Bauwerke & Anlagen": "#dc2626",
  "Berufe & Handwerk": "#ea580c",
  "Kirche & Religion": "#7c3aed",
  Bergbau: "#0891b2",
  "Mythen, Sagen & Werke": "#be185d",
  "Ereignisse & Ideale": "#dc2626",
  Völker: "#059669",
};

export function getThemeGroupColor(group: string): string {
  return THEME_GROUP_COLORS[group as LandmarkGroup | HistoryGroup] ??
    getPlaceGroupColor(group);
}

export interface ThemeAnnotation {
  view: ThemeView;
  group: LandmarkGroup | HistoryGroup;
  subject: string;
  classificationMethod: PlaceClassificationMethod;
  classificationConfidence: PlaceClassificationConfidence;
  sources?: PlaceEvidenceSource[];
}

type ThemeReference = Pick<ThemeAnnotation, "view" | "group" | "subject" | "sources"> &
  Partial<Pick<ThemeAnnotation, "classificationMethod" | "classificationConfidence">>;

const STREET_NAME_INFERENCE = {
  classificationMethod: "street-name-inference",
  classificationConfidence: "medium",
} as const;

const landmark = (group: LandmarkGroup, subject: string): ThemeReference => ({
  view: "landmarks",
  group,
  subject,
});

const history = (group: HistoryGroup, subject: string): ThemeReference => ({
  view: "history",
  group,
  subject,
});

const mountain = (subject: string) => landmark("Berge & Felsen", subject);
const range = (subject: string) => landmark("Gebirge", subject);
const water = (subject: string) => landmark("Gewässer & Täler", subject);
const building = (subject: string) => landmark("Bauwerke & Anlagen", subject);
const trade = (subject: string) => history("Berufe & Handwerk", subject);
const church = (subject: string) => history("Kirche & Religion", subject);
const mining = (subject: string) => history("Bergbau", subject);
const myth = (subject: string) => history("Mythen, Sagen & Werke", subject);
const event = (subject: string) => history("Ereignisse & Ideale", subject);
const people = (subject: string) => history("Völker", subject);
const sourced = (reference: ThemeReference): ThemeReference => ({
  ...reference,
  classificationMethod: "source-backed",
  classificationConfidence: "high",
});

// Keys must stay five-digit WFS IDs on their own lines; the jq candidate
// scripts scan for them.
const THEME_REFERENCES: Record<string, ThemeReference> = {
  // Landschaft & Wahrzeichen: Berge & Felsen
  "07202": mountain("Borsberg"),
  "07380": mountain("Borsberg"),
  "07401": mountain("Borsberg"),
  "08025": mountain("Borsberg"),
  "09232": mountain("Borsberg"),
  "04042": mountain("Keulenberg"),
  "07039": mountain("Kottmar"),
  "07042": mountain("Valtenberg"),
  "08145": mountain("Kahleberg"),
  "09023": mountain("Falkenstein"),
  "09024": mountain("Schrammsteine"),
  "09064": mountain("Zirkelstein"),
  "09066": mountain("Hockstein"),
  "09069": mountain("Zschirnstein"),
  "09096": mountain("Wilisch"),
  "09139": mountain("Großglockner"),
  "09148": mountain("Dachstein"),
  "09239": mountain("Lugberg"),
  "10050": mountain("Großer Winterberg"),
  "10053": mountain("Königstein"),
  "10054": mountain("Lilienstein"),
  "10056": mountain("Bastei"),
  "10059": mountain("Bastei"),
  "10063": mountain("Pfaffenstein"),
  "10065": mountain("Rauenstein"),
  "10077": mountain("Luchberg"),
  "10277": mountain("Gohrisch"),
  "10336": sourced(mountain("Augustusberg bei Bad Gottleuba")),
  "11003": sourced(mountain("Anstieg zur Südhöhe")),
  "12021": sourced(mountain("Hahneberg")),
  "12114": mountain("Collm"),
  "12120": mountain("Windberg"),

  // Landschaft & Wahrzeichen: Gebirge
  "07028": range("Alpen"),
  "07082": range("Karpaten"),
  "07214": range("Beskiden"),
  "08034": range("Teutoburger Wald"),
  "08061": range("Vogesen"),
  "08096": range("Kyffhäuser"),
  "09119": range("Hohe Tauern"),
  "13063": range("Eifel"),
  "13065": range("Rhön"),

  // Landschaft & Wahrzeichen: Gewässer & Täler
  "03116": water("Promnitztal"),
  "05111": water("Oder"),
  "06012": water("Prießnitz"),
  "06184": water("Prießnitz"),
  "07095": water("Wachwitzgrund"),
  "07118": water("Keppgrund"),
  "07162": water("Keppgrund"),
  "07168": water("Elbe"),
  "07470": water("Helfenberger Grund"),
  "07476": water("Keppgrund"),
  "09151": water("Lockwitzbach"),
  "09154": water("Zschierbach"),
  "09174": water("Keppgrund"),
  "09272": water("Zschierbach"),
  "09323": water("Bielatal"),
  "09338": water("Neusiedler See"),
  "09339": water("Lockwitzbach"),
  "10021": water("Kaitzbach"),
  "10184": water("Lockwitzgrund"),
  "11177": water("Lockwitzgrund"),
  "11243": water("Gebergrund"),
  "11260": water("Nöthnitzbach"),
  "12102": water("Kaitzgrund"),
  "14017": water("Weißeritz"),
  "14092": water("Zschonergrund"),
  "14104": water("Zschonergrund"),
  "14105": water("Zschonergrund"),
  "14256": water("Zschonergrund"),
  "14333": water("Elbe"),
  "14530": water("Lotzebach"),
  "14535": water("Zschonergrund"),

  // Landschaft & Wahrzeichen: Bauwerke & Anlagen
  "00016": building("Dresdner Festung"),
  "00058": building("Japanisches Palais"),
  "00065": building("Dresdner Festung"),
  "00140": building("Hoftheater (Semperoper)"),
  "00155": building("Hoftheater (Semperoper)"),
  "00156": building("Brühlsche Terrasse"),
  "00174": building("Residenzschloss"),
  "00175": building("Residenzschloss"),
  "00179": building("Dresdner Festung"),
  "00185": building("Gewandhaus"),
  "00221": building("Brühlsche Terrasse"),
  "00271": building("Kraftwerk Mitte"),
  "01025": building("Spitzhaus"),
  "05221": building("Flughafen Dresden"),
  "05236": building("Hellerschanze"),
  "06036": building("Waldschlößchen"),
  "06043": building("Fischhaus"),
  "07450": building("Fernsehturm Dresden"),
  "08031": building("Wartburg"),
  "08106": building("Niederwalddenkmal"),
  "08108": building("Niederwalddenkmal"),
  "08175": building("Waldschlößchen"),
  "10074": building("Galopprennbahn Seidnitz"),
  "10099": building("Sachsenwerk"),
  "11200": building("Lugturm"),
  "11201": building("Lugturm"),
  "12016": building("Brauerei Feldschlößchen"),
  "12029": sourced({
    ...building("Gastwirtschaft Zum Schweizerhäuschen"),
    sources: [{
      title: "Landeshauptstadt Dresden: Südvorstadt-West",
      url: "https://www.dresden.de/de/rathaus/stadtbezirksaemter/plauen/geschichte/c_01.php",
      note: "Die Schweizer Straße gab dem späteren Villenviertel seinen Namen.",
    }, {
      title: "Stadtwiki Dresden: Schweizerhäuschen",
      url: "https://www.stadtwikidd.de/wiki/Schweizerh%C3%A4uschen",
      note: "Die Straße ist nach der Gastwirtschaft Zum Schweizerhäuschen benannt.",
    }],
  }),
  "12046": building("Hofmühle"),
  "12108": building("Brauerei Felsenkeller"),
  "12113": building("Heidenschanze"),

  // Stadtgeschichte: Berufe & Handwerk
  "00113": trade("Seiler"),
  "00147": trade("Maler"),
  "00159": trade("Töpfer"),
  "00193": trade("Schreiber"),
  "00197": trade("Weber"),
  "00250": trade("Trompeter"),
  "00255": trade("Krämer"),
  "00258": trade("Tuchmacher"),
  "00264": trade("Sporer"),
  "00265": trade("Schösser"),
  "00266": trade("Schuhmacher"),
  "00270": trade("Trabanten"),
  "01041": trade("Treidler"),
  "01043": trade("Flößer"),
  "05098": trade("Hirte"),
  "05250": trade("Vogelsteller"),
  "06034": trade("Jäger"),
  "06150": trade("Hegereiter"),
  "06547": trade("Schmied"),
  "07013": trade("Winzer"),
  "07023": trade("Maler"),
  "07158": trade("Weber"),
  "09235": trade("Hüfner"),
  "14014": trade("Schäfer"),
  "14019": trade("Brauer"),
  "14042": trade("Drescher"),
  "14150": trade("Hirte"),
  "14324": trade("Brauer"),
  "14366": trade("Winzer"),
  "14411": trade("Bäcker"),
  "14419": trade("Gärtner"),

  // Stadtgeschichte: Kirche & Religion
  "00191": church("Pfarre"),
  "00239": church("Kirche"),
  "03020": church("Markuskirche"),
  "03026": church("Markuskirche"),
  "04040": church("Kirche"),
  "04051": church("Petrikirche"),
  "05011": church("Bischof von Meißen"),
  "05103": church("Kirche"),
  "05150": church("Heiliger Florian"),
  "06029": church("Bischof von Meißen"),
  "06064": church("Diakonissenanstalt"),
  "06514": church("Heiliger Florian"),
  "06532": church("Kirche"),
  "07121": church("Kirche"),
  "07487": church("Kirche"),
  "08164": church("Trinitatiskirche"),
  "09129": church("Kirche"),
  "11008": church("Lukaskirche"),
  "11030": church("Lukaskirche"),
  "12033": sourced(church("Kloster Altzella (historischer Zellescher Weg)")),
  "13101": church("Kapelle"),
  "14522": church("Kirche"),

  // Stadtgeschichte: Bergbau
  "07323": mining("Glück auf"),
  "12087": mining("Steinkohle"),
  "12096": mining("Marienschacht"),
  "12125": mining("Grube"),
  "12130": mining("Moritzschacht"),
  "12139": mining("Meiselschacht"),
  "13060": mining("Steiger"),
  "13061": mining("Firste"),
  "13094": mining("Silberfund"),

  // Stadtgeschichte: Mythen, Sagen & Werke
  "04060": myth("Drache"),
  "05232": myth("Ikarus"),
  "05333": myth("Nixe"),
  "09178": myth("Der Freischütz (Weber)"),
  "09180": myth("Oberon (Weber)"),
  "09298": myth("Euryanthe (Weber)"),
  "10052": myth("Herkules"),
  "10303": myth("Herkules"),
  "11049": myth("Paradies"),
  "12005": myth("Flora"),
  "12011": myth("Saxonia"),
  "14036": myth("Gambrinus"),
  "14167": myth("Zwerg"),
  "14339": myth("Gnom"),

  // Stadtgeschichte: Ereignisse & Ideale
  "05021": event("Frieden"),
  "06414": event("Frieden"),
  "07440": event("Frieden"),
  "07448": event("Freundschaft"),
  "08036": event("Frieden"),
  "08041": event("Bundschuh-Bewegung"),
  "10100": event("Volksaufstand vom 17. Juni 1953"),
  "14161": event("Freiheit"),
  "14171": event("Kampf um Alsen (1864)"),
  "14379": event("Frieden"),

  // Stadtgeschichte: Völker
  "08092": people("Alemannen"),
  "08101": people("Franken"),
  "10088": people("Sorben"),
  "11151": people("Langobarden"),
};

export const THEME_BY_STREET_ID = Object.fromEntries(
  Object.entries(THEME_REFERENCES).map(([streetId, reference]) => [
    streetId,
    { ...STREET_NAME_INFERENCE, ...reference },
  ]),
) as Record<string, ThemeAnnotation>;
