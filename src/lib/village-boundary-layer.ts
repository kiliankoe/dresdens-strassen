import type { ExpressionSpecification, LineLayerSpecification } from "maplibre-gl";
import type { ViewMode } from "./types";
import { COLORS } from "./types";
import {
  PROTECTED_VILLAGE_NAMES,
  VILLAGE_BOUNDARY_COLOR,
} from "./village-boundaries";

export const VILLAGE_BOUNDARY_SOURCE_ID = "village-boundaries";
export const VILLAGE_BOUNDARY_LAYER_ID = "village-boundaries-outline";

export function getVillageBoundaryVisibility(viewMode: ViewMode) {
  return viewMode === "villages" ? "visible" : "none";
}

export function getVillageBoundaryPaint(
  selectedVillage: string | null,
): NonNullable<LineLayerSpecification["paint"]> {
  const paint = {
    "line-color": VILLAGE_BOUNDARY_COLOR,
    "line-width": 2,
    "line-opacity": 0.8,
    "line-dasharray": [3, 2],
  };
  if (!selectedVillage || !PROTECTED_VILLAGE_NAMES.has(selectedVillage)) {
    return paint;
  }

  const isSelected: ExpressionSpecification = [
    "in", selectedVillage, ["get", "villages"],
  ];
  return {
    ...paint,
    "line-color": ["case", isSelected, COLORS.highlight, VILLAGE_BOUNDARY_COLOR],
    "line-width": ["case", isSelected, 4, 2],
    "line-opacity": ["case", isSelected, 1, 0.8],
  };
}

export function createVillageBoundaryLayer(
  viewMode: ViewMode,
): LineLayerSpecification {
  return {
    id: VILLAGE_BOUNDARY_LAYER_ID,
    type: "line",
    source: VILLAGE_BOUNDARY_SOURCE_ID,
    layout: {
      visibility: getVillageBoundaryVisibility(viewMode),
      "line-join": "round",
    },
    paint: getVillageBoundaryPaint(null),
  };
}
