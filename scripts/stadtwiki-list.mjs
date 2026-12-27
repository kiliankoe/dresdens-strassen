const entities = { amp: "&", apos: "'", gt: ">", lt: "<", nbsp: " ", quot: '"' };

function decodeHtml(text) {
  return text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, code) => {
    if (code.startsWith("#x")) return String.fromCodePoint(parseInt(code.slice(2), 16));
    if (code.startsWith("#")) return String.fromCodePoint(Number(code.slice(1)));
    return Object.hasOwn(entities, code) ? entities[code] : entity;
  });
}

function streetKey(name) {
  return name.normalize("NFC").trim().replace(/\s+/g, " ").replace(/\b(\d+\.)\s*(?=\p{L})/gu, "$1 ");
}

export function parseStadtwikiStreetList(html) {
  const entries = new Map();
  function add(markup) {
    const link = markup.trim().match(/^<a\b[^>]*\bhref="([^"]+)"[^>]*>([^<]+)<\/a>$/s);
    if (!link) throw new Error(`Unexpected Stadtwiki street entry: ${markup}`);
    const name = decodeHtml(link[2]).trim();
    const url = new URL(decodeHtml(link[1]), "https://www.stadtwikidd.de");
    if (url.origin !== "https://www.stadtwikidd.de" || url.hash) {
      throw new Error(`Unexpected Stadtwiki link for ${name}: ${url.href}`);
    }
    let title;
    if (url.pathname.startsWith("/wiki/")) {
      title = decodeURIComponent(url.pathname.slice("/wiki/".length)).replaceAll("_", " ");
    } else if (url.pathname === "/sw/index.php" && url.searchParams.get("redlink") === "1") {
      title = null;
    } else {
      throw new Error(`Unexpected Stadtwiki link for ${name}: ${url.href}`);
    }
    const key = streetKey(name);
    if (entries.has(key)) throw new Error(`Duplicate Stadtwiki list entry: ${name}`);
    entries.set(key, { name, title });
  }

  for (const [, table] of html.matchAll(/<table\b[^>]*class="artikeltabelle"[^>]*>(.*?)<\/table>/gs)) {
    for (const [, cell] of table.matchAll(/<td\b[^>]*>(.*?)<\/td>/gs)) {
      if (cell.trim()) add(cell);
    }
  }
  for (const [, items] of html.matchAll(/<li>noch einsortieren:\s*(.*?)<\/li>/gs)) {
    for (const [link] of items.matchAll(/<a\b[^>]*>[^<]+<\/a>/g)) add(link);
  }
  return entries;
}

const ABBREVIATED_DISTRICT = / \([A-Z]{2}\)$/;

export function districtStreetNames(name, districts, { includeUnqualified = false } = {}) {
  const abbreviated = ABBREVIATED_DISTRICT.test(name);
  if (!abbreviated && (!includeUnqualified || / \([^()]+\)$/.test(name))) return [];
  const base = name.replace(ABBREVIATED_DISTRICT, "");
  return [...districts].map((district) => `${base} (${district})`);
}

export function matchStadtwikiStreetList(streets, entries, districtsById) {
  const matches = new Map();
  const ambiguous = new Map();
  const claimed = new Set();
  for (const { name, strIdent } of streets) {
    const entry = entries.get(streetKey(name));
    if (entry) {
      matches.set(strIdent, entry);
      claimed.add(entry);
    }
  }

  const candidatesById = new Map();
  const claimCounts = new Map();
  for (const { name, strIdent } of streets) {
    if (matches.has(strIdent)) continue;
    const alternatives = districtStreetNames(name, districtsById.get(strIdent) ?? [], { includeUnqualified: true });
    const candidates = [...new Set(alternatives.map((title) => entries.get(streetKey(title))))]
      .filter((entry) => entry && !claimed.has(entry));
    if (!candidates.length) continue;
    candidatesById.set(strIdent, candidates);
    for (const entry of candidates) claimCounts.set(entry, (claimCounts.get(entry) ?? 0) + 1);
  }
  for (const [id, candidates] of candidatesById) {
    if (candidates.length === 1 && claimCounts.get(candidates[0]) === 1) {
      matches.set(id, candidates[0]);
    } else {
      ambiguous.set(id, candidates);
    }
  }
  return { matches, ambiguous };
}
