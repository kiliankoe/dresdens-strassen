import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { ViewMode } from "../src/lib/types";
import { COLORS } from "../src/lib/types";
import {
  createVillageBoundaryLayer,
  getVillageBoundaryPaint,
  getVillageBoundaryVisibility,
  VILLAGE_BOUNDARY_LAYER_ID,
  VILLAGE_BOUNDARY_SOURCE_ID,
} from "../src/lib/village-boundary-layer";
import {
  PROTECTED_VILLAGE_NAMES,
  VILLAGE_BOUNDARY_COLOR,
  type VillageBoundaryCollection,
} from "../src/lib/village-boundaries";

const boundaries: VillageBoundaryCollection = JSON.parse(
  readFileSync(new URL("../data/village-boundaries.json", import.meta.url), "utf8"),
);

describe("protected village boundary overlay", () => {
  const modes: ViewMode[] = [
    "gender", "era", "germany", "foreign", "nature", "villages", "unclassified",
  ];

  test.each(modes)("only shows outlines in village mode (%s)", (mode) => {
    const visibility = mode === "villages" ? "visible" : "none";
    expect(getVillageBoundaryVisibility(mode)).toBe(visibility);
    expect(createVillageBoundaryLayer(mode).layout?.visibility).toBe(visibility);
  });

  test("draws dashed outlines rather than filled or street-like areas", () => {
    const layer = createVillageBoundaryLayer("villages");
    expect(layer).toMatchObject({
      id: VILLAGE_BOUNDARY_LAYER_ID,
      type: "line",
      source: VILLAGE_BOUNDARY_SOURCE_ID,
      paint: {
        "line-color": VILLAGE_BOUNDARY_COLOR,
        "line-width": 2,
        "line-dasharray": [3, 2],
      },
    });
  });

  test("highlights only the selected street's village with the street highlight colour", () => {
    const matches = ["in", "Gorbitz", ["get", "villages"]];
    expect(getVillageBoundaryPaint("Gorbitz")).toMatchObject({
      "line-color": ["case", matches, COLORS.highlight, VILLAGE_BOUNDARY_COLOR],
      "line-width": ["case", matches, 4, 2],
      "line-opacity": ["case", matches, 1, 0.8],
      "line-dasharray": [3, 2],
    });
    expect(boundaries.features.filter((feature) =>
      feature.properties.villages.includes("Gorbitz"),
    ).map((feature) => feature.properties.ordinanceId)).toEqual(["H-01-07"]);
  });

  test.each(["Omsewitz", "Burgstädtel"])(
    "highlights the shared protected area when selecting %s", (village) => {
      expect(getVillageBoundaryPaint(village)["line-width"]).toEqual([
        "case", ["in", village, ["get", "villages"]], 4, 2,
      ]);
      expect(boundaries.features.filter((feature) =>
        feature.properties.villages.includes(village),
      ).map((feature) => feature.properties.ordinanceId)).toEqual(["H-01-28"]);
    },
  );

  test.each([
    ["Leutewitz", "H-01-19"],
    ["Pestitz", "H-01-14"],
  ])("highlights the ordinance-verified alias %s", (village, ordinanceId) => {
    expect(getVillageBoundaryPaint(village)["line-color"]).toEqual([
      "case", ["in", village, ["get", "villages"]], COLORS.highlight, VILLAGE_BOUNDARY_COLOR,
    ]);
    expect(boundaries.features.filter((feature) =>
      feature.properties.villages.includes(village),
    ).map((feature) => feature.properties.ordinanceId)).toEqual([ordinanceId]);
  });

  test.each([null, "Gompitz", "Gruna", "Unbekannt"])(
    "resets all outlines without a matching selection (%s)", (village) => {
      expect(getVillageBoundaryPaint(village)).toEqual(
        createVillageBoundaryLayer("villages").paint,
      );
    },
  );

  test("legend coverage counts villages, not polygons, without a fallback", () => {
    expect(PROTECTED_VILLAGE_NAMES.size).toBe(36);
    expect(PROTECTED_VILLAGE_NAMES.has("Leutewitz")).toBe(true);
    expect(PROTECTED_VILLAGE_NAMES.has("Pestitz")).toBe(true);
    expect(PROTECTED_VILLAGE_NAMES.has("Omsewitz")).toBe(true);
    expect(PROTECTED_VILLAGE_NAMES.has("Burgstädtel")).toBe(true);
    expect(PROTECTED_VILLAGE_NAMES.has("Gorbitz")).toBe(true);
    expect(PROTECTED_VILLAGE_NAMES.has("Gompitz")).toBe(false);
    expect(PROTECTED_VILLAGE_NAMES.has("Gruna")).toBe(false);
  });
});
