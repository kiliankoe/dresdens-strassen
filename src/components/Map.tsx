import { useEffect, useEffectEvent, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { FeatureCollection, LineString, MultiLineString } from "geojson";
import type { StreetProperties, ViewMode } from "../lib/types";
import {
  COLORS,
  ERA_COLORS,
  getPlaceGroupColor,
  isThemeView,
} from "../lib/types";
import { getThemeGroupColor } from "../lib/theme-data";
import { ROUTE_COLORS } from "../lib/data";
import { STADTWIKI_GROUPS } from "../lib/street-links";
import villageBoundaryDataUrl from "../../data/village-boundaries.json?url";
import {
  VILLAGE_BOUNDARY_ATTRIBUTION,
  VILLAGE_BOUNDARY_LICENSE_URL,
  VILLAGE_BOUNDARY_SOURCE_PAGE,
} from "../lib/village-boundaries";
import {
  createVillageBoundaryLayer,
  getVillageBoundaryPaint,
  getVillageBoundaryVisibility,
  VILLAGE_BOUNDARY_LAYER_ID,
  VILLAGE_BOUNDARY_SOURCE_ID,
} from "../lib/village-boundary-layer";

interface MapProps {
  theme: "light" | "dark";
  data: FeatureCollection<LineString | MultiLineString, StreetProperties>;
  onStreetClick: (properties: StreetProperties | null) => void;
  selectedStreetId: string | null;
  viewMode: ViewMode;
  placeGroups: string[];
  natureGroups: string[];
  themeGroups: string[];
}

function getLineColorExpression(
  viewMode: ViewMode,
  placeGroups: string[],
  natureGroups: string[],
  themeGroups: string[],
): maplibregl.ExpressionSpecification {
  if (viewMode === "gender") {
    return [
      "case",
      ["==", ["get", "isFemale"], true],
      COLORS.female,
      ["==", ["get", "isFemale"], false],
      COLORS.male,
      COLORS.neutral,
    ];
  }

  if (viewMode === "germany" || viewMode === "foreign") {
    return [
      "match",
      ["get", "placeGroup"],
      ...placeGroups.flatMap((group) => [group, getPlaceGroupColor(group)]),
      COLORS.neutral,
    ] as unknown as maplibregl.ExpressionSpecification;
  }

  if (viewMode === "nature") {
    return [
      "match",
      ["get", "natureGroup"],
      ...natureGroups.flatMap((group) => [group, getPlaceGroupColor(group)]),
      COLORS.neutral,
    ] as unknown as maplibregl.ExpressionSpecification;
  }

  if (isThemeView(viewMode)) {
    if (themeGroups.length === 0) return ["literal", COLORS.neutral];
    return [
      "match",
      ["get", "themeGroup"],
      ...themeGroups.flatMap((group) => [group, getThemeGroupColor(group)]),
      COLORS.neutral,
    ] as unknown as maplibregl.ExpressionSpecification;
  }

  if (viewMode === "villages") {
    return ["literal", getPlaceGroupColor("Alte Dorfkerne")];
  }

  if (viewMode === "routes") {
    return [
      "match",
      ["get", "routeCode"],
      ...Object.entries(ROUTE_COLORS).flat(),
      COLORS.neutral,
    ] as unknown as maplibregl.ExpressionSpecification;
  }

  if (viewMode === "unclassified") {
    return [
      "match",
      ["get", "stadtwikiGroup"],
      ...Object.entries(STADTWIKI_GROUPS).flatMap(([group, { color }]) => [group, color]),
      COLORS.neutral,
    ] as unknown as maplibregl.ExpressionSpecification;
  }

  return [
    "match",
    ["get", "era"],
    "medieval",
    ERA_COLORS.medieval,
    "century16",
    ERA_COLORS.century16,
    "century17",
    ERA_COLORS.century17,
    "century18",
    ERA_COLORS.century18,
    "preUnification",
    ERA_COLORS.preUnification,
    "wilhelmine",
    ERA_COLORS.wilhelmine,
    "weimar",
    ERA_COLORS.weimar,
    "thirdReich",
    ERA_COLORS.thirdReich,
    "gdr",
    ERA_COLORS.gdr,
    "postReunification",
    ERA_COLORS.postReunification,
    "unknown",
    ERA_COLORS.unknown,
    COLORS.neutral,
  ];
}

const DRESDEN_CENTER: [number, number] = [13.7372, 51.0504];
const INITIAL_ZOOM = 12;
const BASEMAP_STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

export function Map({
  theme,
  data,
  onStreetClick,
  selectedStreetId,
  viewMode,
  placeGroups,
  natureGroups,
  themeGroups,
}: MapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const displayedData = useRef<MapProps["data"] | null>(null);
  const requestedTheme = useRef(theme);

  // Style loads can arrive after filters or selection have changed.
  const updateMap = useEffectEvent(() => {
    const instance = map.current;
    if (
      !instance ||
      ![
        VILLAGE_BOUNDARY_LAYER_ID,
        "streets-highlight",
        "streets-line",
        "streets-hitarea",
      ].every((id) => instance.getLayer(id))
    ) return;

    const source = instance.getSource("streets") as
      | maplibregl.GeoJSONSource
      | undefined;
    if (!source) return;
    if (displayedData.current !== data) {
      source.setData(data);
      displayedData.current = data;
    }
    instance.setPaintProperty("streets-highlight", "line-opacity", [
      "case",
      ["==", ["get", "strIdent"], selectedStreetId ?? ""],
      1,
      0,
    ]);
    instance.setPaintProperty(
      "streets-line",
      "line-color",
      getLineColorExpression(viewMode, placeGroups, natureGroups, themeGroups),
    );
    const selectedVillage = data.features.find(
      (feature) => feature.properties.strIdent === selectedStreetId,
    )?.properties.villageName ?? null;
    for (const [property, value] of Object.entries(
      getVillageBoundaryPaint(selectedVillage),
    )) {
      instance.setPaintProperty(VILLAGE_BOUNDARY_LAYER_ID, property, value);
    }
    instance.setLayoutProperty(
      VILLAGE_BOUNDARY_LAYER_ID,
      "visibility",
      getVillageBoundaryVisibility(viewMode),
    );
  });
  const selectStreet = useEffectEvent((street: StreetProperties | null) => {
    onStreetClick(street);
  });

  useEffect(() => {
    if (!mapContainer.current) return;

    if (map.current) {
      map.current.resize();
      return;
    }

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: BASEMAP_STYLES[requestedTheme.current],
      center: DRESDEN_CENTER,
      zoom: INITIAL_ZOOM,
    });

    map.current.addControl(new maplibregl.NavigationControl(), "bottom-right");

    const instance = map.current;
    instance.on("style.load", () => {
      if (map.current !== instance) return;

      if (!instance.getSource(VILLAGE_BOUNDARY_SOURCE_ID)) {
        instance.addSource(VILLAGE_BOUNDARY_SOURCE_ID, {
          type: "geojson",
          data: villageBoundaryDataUrl,
          attribution: `<a href="${VILLAGE_BOUNDARY_SOURCE_PAGE}" title="${VILLAGE_BOUNDARY_ATTRIBUTION}">Landeshauptstadt Dresden: Erhaltungssatzungen</a> · <a href="${VILLAGE_BOUNDARY_LICENSE_URL}">dl-de/by-2-0</a> (Auswahl)`,
        });
      }
      if (!instance.getLayer(VILLAGE_BOUNDARY_LAYER_ID)) {
        instance.addLayer(createVillageBoundaryLayer("gender"));
      }
      if (!instance.getSource("streets")) {
        instance.addSource("streets", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
        displayedData.current = null;
      }

      if (!instance.getLayer("streets-highlight")) {
        instance.addLayer({
          id: "streets-highlight",
          type: "line",
          source: "streets",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": COLORS.highlight,
            "line-width": 10,
            "line-opacity": 0,
          },
        });
      }

      if (!instance.getLayer("streets-line")) {
        instance.addLayer({
          id: "streets-line",
          type: "line",
          source: "streets",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": COLORS.neutral,
            "line-width": 4,
            "line-opacity": 0.85,
          },
        });
      }

      if (!instance.getLayer("streets-hitarea")) {
        instance.addLayer({
          id: "streets-hitarea",
          type: "line",
          source: "streets",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": "transparent",
            "line-width": 16,
            "line-opacity": 0,
          },
        });
      }
      updateMap();
    });

    map.current.on("click", "streets-hitarea", (e) => {
      e.preventDefault();
      if (e.features && e.features.length > 0) {
        const feature = e.features[0];
        selectStreet(feature.properties as StreetProperties);
      }
    });

    map.current.on("click", (e) => {
      if (!map.current?.getLayer("streets-hitarea")) return;
      const features = map.current.queryRenderedFeatures(e.point, {
        layers: ["streets-hitarea"],
      });
      if (features.length === 0) {
        selectStreet(null);
      }
    });

    map.current.on("mouseenter", "streets-hitarea", () => {
      if (map.current) {
        map.current.getCanvas().style.cursor = "pointer";
      }
    });

    map.current.on("mouseleave", "streets-hitarea", () => {
      if (map.current) {
        map.current.getCanvas().style.cursor = "";
      }
    });

    return () => {
      instance.remove();
      map.current = null;
      displayedData.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current || requestedTheme.current === theme) return;
    requestedTheme.current = theme;
    map.current.getCanvas().style.cursor = "";
    // Replace synchronously so updates cannot target layers from the old style.
    // MapLibre retains the camera and cancels any previous style request.
    map.current.setStyle(BASEMAP_STYLES[theme], { diff: false });
  }, [theme]);

  useEffect(() => {
    updateMap();
  }, [data, selectedStreetId, viewMode, placeGroups, natureGroups, themeGroups]);

  return <div ref={mapContainer} className="map-container" />;
}
