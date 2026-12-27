import stadtwikiStreets from "../../data/stadtwiki-streets.json";
import type { StadtwikiGroup, StreetProperties } from "./types";

export const STADTWIKI_GROUPS = {
  found: { label: "Mit Stadtwiki-Seite", color: "#168373" },
  missing: { label: "Ohne gefundene Stadtwiki-Seite", color: "#c46312" },
  unknown: { label: "Stadtwiki offen", color: "#7665a6" },
} satisfies Record<StadtwikiGroup, { label: string; color: string }>;

const streetTitles: Partial<Record<string, string | null>> = stadtwikiStreets;

export function getStadtwikiTitle(name: string): string | null | undefined {
  return Object.hasOwn(streetTitles, name) ? streetTitles[name] : undefined;
}

export function getStadtwikiGroup(name: string): StadtwikiGroup {
  const title = getStadtwikiTitle(name);
  return title === undefined ? "unknown" : title === null ? "missing" : "found";
}

const SOURCE_LABELS: Record<string, string> = {
  "stadtwikidd.de": "Stadtwiki",
  "de.wikipedia.org": "Wikipedia",
  "de.wikisource.org": "Wikisource",
  "commons.wikimedia.org": "Wikimedia Commons",
  "dresdner-stadtteile.info": "Dresdner Stadtteile",
  "dresdens-stadtteile.de": "Dresdner Stadtteile",
  "bruehl-baden.de": "Gemeinde Brühl",
  "cossebaude.de": "Cossebaude",
  "boxdorf.net": "Heimatverein Boxdorf",
  "elbhang-kurier.de": "Elbhang-Kurier",
  "hov.isgv.de": "Historisches Ortsverzeichnis",
};

export function getSourceLabel(url: string): string {
  const hostname = new URL(url).hostname.replace(/^www\./, "");
  return SOURCE_LABELS[hostname] ?? hostname;
}

export function getStreetTriviaLink(
  street: Pick<StreetProperties, "name" | "placeEvidence">,
) {
  const baseName = street.name.replace(/\s+\([^)]*\)$/, "");
  const article = street.placeEvidence?.sources.find((source) => {
    const url = new URL(source.url);
    if (url.origin !== "https://www.stadtwikidd.de" ||
      !url.pathname.startsWith("/wiki/")) return false;

    const title = decodeURIComponent(url.pathname.slice("/wiki/".length))
      .replaceAll("_", " ");
    return title === street.name || title === baseName ||
      title.startsWith(`${baseName} (`);
  });

  if (article) {
    return { url: article.url, label: "Stadtwiki", title: article.title };
  }

  const title = getStadtwikiTitle(street.name);
  if (title) {
    return {
      url: `https://www.stadtwikidd.de/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`,
      label: "Stadtwiki",
      title: `Stadtwiki Dresden: ${title}`,
    };
  }

  return {
    url: `https://www.stadtwikidd.de/wiki/Spezial:Suche?search=${encodeURIComponent(street.name)}`,
    label: "Stadtwiki",
    title: `Im Stadtwiki nach „${street.name}“ suchen`,
  };
}
