import type { FeatureCollection, LineString, MultiLineString } from "geojson";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type SetStateAction,
} from "react";
import streetDataUrl from "../data/streets.json?url";
import "./App.css";
import { AboutModal } from "./components/AboutModal";
import { InfoPanel } from "./components/InfoPanel";
import { Legend } from "./components/Legend";
import { Map } from "./components/Map";
import {
  filterFeatures,
  isUnclassifiedStreet,
  listStreets,
  parseGeoJSON,
  type WFSGeoJSON,
} from "./lib/data";
import {
  getResolvedTheme,
  getThemePreference,
  setThemePreference,
  subscribeToTheme,
} from "./lib/theme";
import type {
  FilterState,
  HistoricalEra,
  StreetCategory,
  StreetProperties,
  ThemeViewMode,
} from "./lib/types";
import {
  getActiveFilters,
  getUrlSelectionSnapshot,
  readUrlSelection,
  subscribeToUrlSelection,
  updateUrlSelection,
} from "./lib/url-selection";

type StreetData = FeatureCollection<
  LineString | MultiLineString,
  StreetProperties
>;

function App() {
  const themePreference = useSyncExternalStore(subscribeToTheme, getThemePreference);
  const theme = useSyncExternalStore(subscribeToTheme, getResolvedTheme);
  const [allData, setAllData] = useState<StreetData | null>(null);
  const [loadError, setLoadError] = useState(false);

  const search = useSyncExternalStore(
    subscribeToUrlSelection,
    getUrlSelectionSnapshot,
    () => "",
  );
  const { filters: urlFilters, streetId } = useMemo(
    () => readUrlSelection(search),
    [search],
  );
  const filters = useMemo(() => getActiveFilters(urlFilters), [urlFilters]);
  const setFilters = useCallback(
    (next: SetStateAction<FilterState>, replace = false) => {
      updateUrlSelection(
        (current) => ({
          ...current,
          filters: typeof next === "function" ? next(current.filters) : next,
        }),
        replace,
      );
    },
    [],
  );
  const selectedStreet = useMemo(
    () =>
      allData?.features.find(
        (feature) => feature.properties.strIdent === streetId,
      )?.properties ?? null,
    [allData, streetId],
  );

  const [isAboutOpen, setIsAboutOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadStreetData() {
      try {
        const response = await fetch(streetDataUrl, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Street data request failed: ${response.status}`);
        }
        const geojsonData: WFSGeoJSON = await response.json();
        const data = parseGeoJSON(geojsonData);
        if (!controller.signal.aborted) setAllData(data);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Failed to load street data", error);
        setLoadError(true);
      }
    }

    void loadStreetData();
    return () => controller.abort();
  }, []);

  const filteredData = useMemo(() => {
    if (!allData) return null;
    return filterFeatures(
      allData,
      filters.showAllStreets,
      filters.viewMode,
      filters.genderFilter,
      filters.categoryFilters,
      filters.eraFilter,
      filters.placeFilters,
      filters.natureFilters,
      filters.themeFilters,
      filters.routeFilters,
      filters.stadtwikiFilters,
    );
  }, [allData, filters]);

  const stats = useMemo(() => {
    if (!allData) return { total: 0, namedAfterPerson: 0, female: 0, male: 0 };

    const total = allData.features.length;
    const namedAfterPerson = allData.features.filter(
      (f) => f.properties.person,
    ).length;
    const female = allData.features.filter(
      (f) => f.properties.isFemale === true,
    ).length;
    const male = allData.features.filter(
      (f) => f.properties.isFemale === false,
    ).length;

    return { total, namedAfterPerson, female, male };
  }, [allData]);

  const categoryCounts = useMemo(() => {
    if (!allData) return {} as Record<StreetCategory, number>;

    const counts: Record<StreetCategory, number> = {
      kuenstler: 0,
      schriftsteller: 0,
      wissenschaftler: 0,
      politiker: 0,
      musiker: 0,
      adel: 0,
      paedagoge: 0,
      antifaschist: 0,
      andere: 0,
    };

    for (const feature of allData.features) {
      const { person, isFemale, category, era } = feature.properties;
      if (!person || !category) continue;
      if (filters.genderFilter === "female" && isFemale !== true) continue;
      if (filters.genderFilter === "male" && isFemale !== false) continue;
      if (filters.eraFilter !== "all" && era !== filters.eraFilter) continue;
      counts[category]++;
    }

    return counts;
  }, [allData, filters.genderFilter, filters.eraFilter]);

  const eraCounts = useMemo(() => {
    if (!allData) return {} as Record<HistoricalEra, number>;

    const counts: Record<HistoricalEra, number> = {
      medieval: 0,
      century16: 0,
      century17: 0,
      century18: 0,
      preUnification: 0,
      wilhelmine: 0,
      weimar: 0,
      thirdReich: 0,
      gdr: 0,
      postReunification: 0,
      unknown: 0,
    };

    for (const feature of allData.features) {
      const { person, era, isFemale, category } = feature.properties;
      if (!person || !era) continue;
      if (filters.genderFilter === "female" && isFemale !== true) continue;
      if (filters.genderFilter === "male" && isFemale !== false) continue;
      if (
        filters.categoryFilters.length > 0 &&
        !filters.categoryFilters.includes(category!)
      ) {
        continue;
      }

      counts[era]++;
    }

    return counts;
  }, [allData, filters.genderFilter, filters.categoryFilters]);

  useEffect(() => {
    if (!allData || getUrlSelectionSnapshot() !== search) return;
    const categoryFilters = filters.categoryFilters.filter(
      (category) => categoryCounts[category] > 0,
    );
    // Recount after dropping categories before deciding whether to reset the era.
    if (categoryFilters.length !== filters.categoryFilters.length) {
      setFilters((f) => ({ ...f, categoryFilters }), true);
    } else if (filters.eraFilter !== "all" && eraCounts[filters.eraFilter] === 0) {
      setFilters((f) => ({ ...f, eraFilter: "all" }), true);
    }
  }, [allData, search, categoryCounts, eraCounts, filters, setFilters]);

  const germanyCounts = useMemo(() => {
    if (!allData) return {} as Record<string, number>;

    const counts: Record<string, number> = {};
    for (const feature of allData.features) {
      const { placeGroup, placeKind } = feature.properties;
      if (placeGroup && (placeKind === "bundesland" || placeKind === "city")) {
        counts[placeGroup] = (counts[placeGroup] ?? 0) + 1;
      }
    }

    return counts;
  }, [allData]);

  const foreignCounts = useMemo(() => {
    if (!allData) return {} as Record<string, number>;

    const counts: Record<string, number> = {};
    for (const feature of allData.features) {
      const { placeGroup, placeKind } = feature.properties;
      if (placeGroup && placeKind === "country") {
        counts[placeGroup] = (counts[placeGroup] ?? 0) + 1;
      }
    }

    return counts;
  }, [allData]);

  const placeGroups = useMemo(
    () => [...new Set([...Object.keys(germanyCounts), ...Object.keys(foreignCounts)])],
    [foreignCounts, germanyCounts],
  );

  const natureCounts = useMemo(() => {
    if (!allData) return {} as Record<string, number>;

    const counts: Record<string, number> = {};
    for (const feature of allData.features) {
      const { natureGroup } = feature.properties;
      if (natureGroup) counts[natureGroup] = (counts[natureGroup] ?? 0) + 1;
    }

    return counts;
  }, [allData]);

  const natureGroups = useMemo(() => Object.keys(natureCounts), [natureCounts]);

  const themeCounts = useMemo(() => {
    const counts: Record<ThemeViewMode, Record<string, number>> = {
      landmarks: {},
      history: {},
    };
    for (const feature of allData?.features ?? []) {
      const { themeView, themeGroup } = feature.properties;
      if (!themeView || !themeGroup) continue;
      counts[themeView][themeGroup] = (counts[themeView][themeGroup] ?? 0) + 1;
    }
    return counts;
  }, [allData]);

  const themeGroups = useMemo(
    () => Object.values(themeCounts).flatMap((counts) => Object.keys(counts)),
    [themeCounts],
  );

  const { routeCounts, stadtwikiCounts } = useMemo(() => {
    const routeCounts: Record<string, number> = {};
    const stadtwikiCounts = { found: 0, missing: 0, unknown: 0 };
    const seen = new Set<string>();
    for (const { properties } of allData?.features ?? []) {
      const { routeCode, strIdent, stadtwikiGroup } = properties;
      if (seen.has(strIdent)) continue;
      seen.add(strIdent);
      if (routeCode) routeCounts[routeCode] = (routeCounts[routeCode] ?? 0) + 1;
      else if (isUnclassifiedStreet(properties)) stadtwikiCounts[stadtwikiGroup]++;
    }
    return { routeCounts, stadtwikiCounts };
  }, [allData]);

  const listedStreets = useMemo(
    () => listStreets(filteredData?.features ?? []),
    [filteredData],
  );


  const handleStreetClick = (properties: StreetProperties | null) => {
    updateUrlSelection((current) => ({
      ...current,
      streetId: properties?.strIdent ?? null,
    }));
  };

  const handleCloseInfo = () => {
    handleStreetClick(null);
  };

  if (loadError) {
    return (
      <div className="loading">
        <p role="alert">
          Straßendaten konnten nicht geladen werden. Bitte lade die Seite erneut.
        </p>
      </div>
    );
  }

  if (!filteredData) {
    return (
      <div className="loading">
        <p>Lade Straßendaten...</p>
      </div>
    );
  }

  return (
    <div className="app">
      <Map
        theme={theme}
        data={filteredData}
        onStreetClick={handleStreetClick}
        selectedStreetId={selectedStreet?.strIdent ?? null}
        viewMode={filters.viewMode}
        placeGroups={placeGroups}
        natureGroups={natureGroups}
        themeGroups={themeGroups}
      />
      <Legend
        themePreference={themePreference}
        onThemeChange={setThemePreference}
        filters={filters}
        onFilterChange={setFilters}
        stats={stats}
        categoryCounts={categoryCounts}
        eraCounts={eraCounts}
        germanyCounts={germanyCounts}
        foreignCounts={foreignCounts}
        natureCounts={natureCounts}
        themeCounts={themeCounts}
        routeCounts={routeCounts}
        stadtwikiCounts={stadtwikiCounts}
        listedStreets={listedStreets}
        selectedStreetId={selectedStreet?.strIdent ?? null}
        onStreetSelect={handleStreetClick}
        onAboutClick={() => setIsAboutOpen(true)}
      />
      <InfoPanel street={selectedStreet} onClose={handleCloseInfo} />
      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        stats={stats}
        lastUpdated={__DATA_LAST_UPDATED__}
      />
    </div>
  );
}

export default App;
