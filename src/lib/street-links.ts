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

// Display names sometimes include historical aliases or omit the article's qualifier.
const WIKIPEDIA_TITLES = new Map([
  ["Bodenbach · Tschechien", "Podmokly (Děčín)"],
  ["Brno (Brünn) · Tschechien", "Brünn"],
  ["Bühlau · Dresden", "Bühlau/Weißer Hirsch"],
  ["Cotta · Dresden", "Cotta (Dresden)"],
  ["Cunnersdorf · Dresden", "Cunnersdorf (Dresden)"],
  ["Deuben · Sachsen", "Deuben (Freital)"],
  ["Dobritz · Dresden", "Dobritz (Dresden)"],
  ["Döhlen · Sachsen", "Döhlen (Freital)"],
  ["Hermannstadt (Sibiu) · Rumänien", "Hermannstadt"],
  ["Hultschin (Hlučín) · Tschechien", "Hlučín"],
  ["Iglau (Jihlava) · Tschechien", "Jihlava"],
  ["Kap Arkona (Rügen) · Mecklenburg-Vorpommern", "Kap Arkona"],
  ["Klausenburg (Cluj-Napoca) · Rumänien", "Cluj-Napoca"],
  ["Klingenberg · Sachsen", "Klingenberg (Sachsen)"],
  ["Kronstadt (Brașov) · Rumänien", "Brașov"],
  ["Königsberg (heute Kaliningrad) · Russland", "Königsberg (Preußen)"],
  ["Leubnitz · Dresden", "Leubnitz-Neuostra"],
  ["Meran (Merano) · Italien", "Meran"],
  ["Neudeck (Ogrodzieniec bei Kisielice) · Polen", "Ogrodzieniec (Kisielice)"],
  ["Neustadt · Dresden", "Neustadt (Dresden)"],
  ["Plauen · Dresden", "Plauen (Dresden)"],
  ["Strehlen · Dresden", "Strehlen (Dresden)"],
  ["Teplitz · Tschechien", "Teplice"],
  ["Tetschen · Tschechien", "Děčín"],
  ["Trient (Trento) · Italien", "Trient"],
  ["Troppau (Opava) · Tschechien", "Opava"],
  ["Ústí nad Labem (Aussig) · Tschechien", "Ústí nad Labem"],
  ["Vorwerk Reisewitz · Dresden", "Dresden"],
  ["Weißig · Dresden", "Weißig (Dresden)"],
  ["Wilschdorf · Dresden", "Wilschdorf (Dresden)"],
]);

export function getPlaceWikipediaLink(
  street: Pick<StreetProperties, "placeName" | "placeGroup">,
) {
  const { placeName, placeGroup } = street;
  if (!placeName || !placeGroup) return null;

  const title = WIKIPEDIA_TITLES.get(`${placeName} · ${placeGroup}`) ?? placeName;
  return {
    url: `https://de.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`,
    label: "Wikipedia",
    title: `Wikipedia: ${title}`,
  };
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
