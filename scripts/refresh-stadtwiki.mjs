import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
});
let streets;
try {
  const { isUnclassifiedStreet, listStreets, parseGeoJSON } =
    await server.ssrLoadModule("/src/lib/data.ts");
  const data = JSON.parse(readFileSync(new URL("../data/streets.json", import.meta.url), "utf8"));
  streets = listStreets(parseGeoJSON(data).features).filter(isUnclassifiedStreet);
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

const candidates = new Map(streets.map(({ name, strIdent }) => {
  const abbreviated = name.match(/^(.+) \([A-Z]{2}\)$/);
  const alternatives = abbreviated
    ? [...(districtsById.get(strIdent) ?? [])].map((district) => `${abbreviated[1]} (${district})`)
    : [];
  return [name, [name, ...alternatives]];
}));
const names = [...new Set([...candidates.values()].flat())];
const titles = new Map();
for (let offset = 0; offset < names.length; offset += 50) {
  if (offset > 0) await setTimeout(250);
  const batch = names.slice(offset, offset + 50);
  const api = new URL("https://www.stadtwikidd.de/sw/api.php");
  api.search = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    redirects: "1",
    titles: batch.join("|"),
  });
  const { query, error } = JSON.parse(execFileSync("curl", [
    "--fail", "--silent", "--show-error", "--retry", "2", "--max-time", "15",
    api.href,
  ], { encoding: "utf8" }));
  if (!query?.pages) throw new Error(error?.info ?? "Missing Stadtwiki page results");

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

const reviewedTitles = new Map([
  // City street 06311 runs along Weißig/Bühlau; the Bühlau redirect refers to the former name of Neugersdorfer Straße.
  ["Grenzweg (SW)", "Grenzweg (Weißig)"],
]);

const results = [];
for (const [name, [exact, ...alternatives]] of candidates) {
  const alternateTitles = new Set(alternatives.map((title) => titles.get(title)).filter(Boolean));
  const reviewedTitle = reviewedTitles.get(name);
  const verified = alternateTitles.has(reviewedTitle) ? reviewedTitle : undefined;
  if (!titles.get(exact) && !verified && alternateTitles.size > 1) {
    console.warn(`Ambiguous Stadtwiki result for ${name}: ${[...alternateTitles].join(", ")}`);
    continue;
  }
  const title = titles.get(exact) ?? verified ?? [...alternateTitles][0] ?? null;
  if (title && name !== title) console.log(`${name} → ${title}`);
  results.push([name, title]);
}
const found = results.filter(([, title]) => title !== null).length;
console.log(`${found} found, ${results.length - found} not found, ${candidates.size - results.length} ambiguous`);
writeFileSync(new URL("../data/stadtwiki-streets.json", import.meta.url),
  `${JSON.stringify(Object.fromEntries(results), null, 2)}\n`);
