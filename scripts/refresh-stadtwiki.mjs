import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
import { createServer } from "vite";
import { districtStreetNames, matchStadtwikiStreetList, parseStadtwikiStreetList } from "./stadtwiki-list.mjs";

function request(params) {
  const api = new URL("https://www.stadtwikidd.de/sw/api.php");
  api.search = new URLSearchParams({ format: "json", formatversion: "2", ...params });
  const result = JSON.parse(execFileSync("curl", [
    "--fail", "--silent", "--show-error", "--retry", "2", "--max-time", "25",
    api.href,
  ], { encoding: "utf8" }));
  if (result.error) throw new Error(result.error.info);
  return result;
}

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
});
let streets;
let unclassified;
try {
  const { isUnclassifiedStreet, listStreets, parseGeoJSON } =
    await server.ssrLoadModule("/src/lib/data.ts");
  const data = JSON.parse(readFileSync(new URL("../data/streets.json", import.meta.url), "utf8"));
  streets = listStreets(parseGeoJSON(data).features);
  unclassified = new Set(streets.filter(isUnclassifiedStreet).map(({ strIdent }) => strIdent));
} finally {
  await server.close();
}

const districtsById = new Map();
for (const line of readFileSync(new URL("../data/strassenverzeichnis.csv", import.meta.url), "utf8").split("\n")) {
  const [, id, , , , , , locality, district] = line.split(";");
  if (!/^\d+$/.test(id) || !district) continue;
  const districts = districtsById.get(id) ?? new Set();
  for (const field of [locality, district]) {
    const name = field.replaceAll('"', "").trim();
    if (name) districts.add(name);
  }
  districtsById.set(id, districts);
}

const { parse } = request({ action: "parse", page: "Liste Dresdner Straßen", prop: "text|revid" });
const entries = parseStadtwikiStreetList(parse.text);
if (entries.size < 3000) throw new Error(`Unexpectedly short Stadtwiki street list: ${entries.size}`);
const { matches, ambiguous } = matchStadtwikiStreetList(streets, entries, districtsById);
const matchedEntries = new Set(matches.values());
console.log(`Stadtwiki list revision ${parse.revid}: ${entries.size} entries, ${matches.size} matches`);
for (const entry of entries.values()) {
  if (!matchedEntries.has(entry)) console.log(`Without unique map match: ${entry.name}`);
}
const reviewedTitles = new Map([
  // These municipal IDs are additional segments of the routes described in the articles.
  ["03124", "Augustusweg"],
  ["07514", "Hornweg"],
]);
for (const { name, strIdent } of streets) {
  if (ambiguous.has(strIdent)) {
    console.warn(`Ambiguous Stadtwiki list match for ${name}: ${ambiguous.get(strIdent).map((entry) => entry.name).join(", ")}`);
  }
}

const candidates = new Map(streets
  .filter(({ routeCode, strIdent }) => !routeCode && !ambiguous.has(strIdent) && !matches.has(strIdent) &&
    (unclassified.has(strIdent) || reviewedTitles.has(strIdent)))
  .map(({ name, strIdent }) => {
    const reviewed = reviewedTitles.get(strIdent);
    return [strIdent, reviewed ? [reviewed, name] : [name, ...districtStreetNames(name, districtsById.get(strIdent) ?? [])]];
  }));
const names = [...new Set([...candidates.values()].flat())];
const titles = new Map();
for (let offset = 0; offset < names.length; offset += 50) {
  if (offset > 0) await setTimeout(250);
  const batch = names.slice(offset, offset + 50);
  const { query } = request({ action: "query", redirects: "1", titles: batch.join("|") });
  if (!query?.pages) throw new Error("Missing Stadtwiki page results");

  const aliases = new Map([...(query.normalized ?? []), ...(query.redirects ?? [])]
    .map(({ from, to }) => [from, to]));
  const pages = new Map(query.pages.map((page) => [page.title, page]));
  for (const name of batch) {
    let title = name;
    const seen = new Set();
    while (aliases.has(title) && !seen.has(title)) {
      seen.add(title);
      title = aliases.get(title);
    }
    const page = pages.get(title);
    if (page?.ns === 0 && page.pageid > 0) {
      titles.set(name, page.title);
    } else if (page?.missing === true) {
      titles.set(name, null);
    } else {
      throw new Error(`Unresolved Stadtwiki result for ${name}`);
    }
  }
}

const results = [];
for (const { name, strIdent, routeCode } of streets) {
  if (routeCode || ambiguous.has(strIdent)) continue;
  const entry = matches.get(strIdent);
  const lookup = candidates.get(strIdent);
  if (entry) {
    results.push([name, entry.title]);
  } else if (lookup) {
    const [exact, ...alternatives] = lookup;
    const alternateTitles = new Set(alternatives.map((title) => titles.get(title)).filter(Boolean));
    if (!titles.get(exact) && alternateTitles.size > 1) {
      console.warn(`Ambiguous Stadtwiki result for ${name}: ${[...alternateTitles].join(", ")}`);
      continue;
    }
    results.push([name, titles.get(exact) ?? [...alternateTitles][0] ?? null]);
  }
}
const found = results.filter(([, title]) => title !== null).length;
console.log(`${found} article links, ${results.length - found} checked misses`);
const byName = new Map(results);
if (byName.size !== results.length) throw new Error("Duplicate municipal street names in Stadtwiki results");
writeFileSync(new URL("../data/stadtwiki-streets.json", import.meta.url),
  `${JSON.stringify(Object.fromEntries(byName), null, 2)}\n`);
