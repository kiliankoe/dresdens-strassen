import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  prepareVillageBoundaries,
  VILLAGE_BOUNDARY_SOURCE_URL,
} from "../src/lib/village-boundaries.ts";

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const response = await fetch(VILLAGE_BOUNDARY_SOURCE_URL, {
    headers: { Accept: "application/geo+json, application/json" },
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) {
    throw new Error(`Village boundary fetch failed: HTTP ${response.status}`);
  }
  // Complete validation happens before opening the existing snapshot for writing.
  const collection = prepareVillageBoundaries(await response.json());
  await writeFile(
    new URL("../data/village-boundaries.json", import.meta.url),
    `${JSON.stringify(collection, null, 2)}\n`,
  );
  const villages = new Set(
    collection.features.flatMap((feature) => feature.properties.villages),
  );
  console.log(
    `Updated ${collection.features.length} protected areas covering ${villages.size} villages.`,
  );
}
