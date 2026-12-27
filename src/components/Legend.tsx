import { useMemo, useState } from "react";
import type { ThemePreference } from "../lib/theme";
import {
  PROTECTED_VILLAGE_NAMES,
  VILLAGE_BOUNDARY_ATTRIBUTION,
  VILLAGE_BOUNDARY_COLOR,
  VILLAGE_BOUNDARY_LICENSE_URL,
  VILLAGE_BOUNDARY_SOURCE_PAGE,
} from "../lib/village-boundaries";
import type {
  FilterState,
  HistoricalEra,
  PersonGender,
  StreetCategory,
  StreetProperties,
  ThemeViewMode,
  ViewMode,
} from "../lib/types";
import {
  CATEGORY_LABELS,
  COLORS,
  ERA_COLORS,
  ERA_LABELS,
  ERA_ORDER,
  getPlaceGroupColor,
  isThemeView,
  THEME_VIEW_LABELS,
} from "../lib/types";
import { getThemeGroupColor } from "../lib/theme-data";

interface LegendProps {
  themePreference: ThemePreference;
  onThemeChange: (preference: ThemePreference) => void;
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  stats: {
    total: number;
    namedAfterPerson: number;
    female: number;
    male: number;
  };
  categoryCounts: Record<StreetCategory, number>;
  eraCounts: Record<HistoricalEra, number>;
  germanyCounts: Record<string, number>;
  foreignCounts: Record<string, number>;
  natureCounts: Record<string, number>;
  themeCounts: Record<ThemeViewMode, Record<string, number>>;
  listedStreets: StreetProperties[];
  selectedStreetId: string | null;
  onStreetSelect: (street: StreetProperties) => void;
  onAboutClick: () => void;
}

const getInitialExpandedState = () => {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 768px)").matches;
};

export function Legend({
  themePreference,
  onThemeChange,
  filters,
  onFilterChange,
  stats,
  categoryCounts,
  eraCounts,
  germanyCounts,
  foreignCounts,
  natureCounts,
  themeCounts,
  listedStreets,
  selectedStreetId,
  onStreetSelect,
  onAboutClick,
}: LegendProps) {
  const [isExpanded, setIsExpanded] = useState(getInitialExpandedState);
  const isVillageView = filters.viewMode === "villages";
  const activeThemeView = isThemeView(filters.viewMode) ? filters.viewMode : null;
  const hasStreetSummary = isVillageView || filters.viewMode === "unclassified";

  const sortedCategories = useMemo(() => {
    return Object.entries(CATEGORY_LABELS)
      .map(([key, label]) => ({
        key: key as StreetCategory,
        label,
        count: categoryCounts[key as StreetCategory] || 0,
      }))
      .sort(
        (a, b) => b.count - a.count || a.label.localeCompare(b.label, "de"),
      );
  }, [categoryCounts]);

  const sortedEras = useMemo(() => {
    return ERA_ORDER.filter((key) => key !== "unknown" || eraCounts.unknown > 0)
      .filter((key) => eraCounts[key] > 0)
      .map((key) => ({
        key,
        label: ERA_LABELS[key],
        count: eraCounts[key] || 0,
        color: ERA_COLORS[key],
      }));
  }, [eraCounts]);

  const sortedGermanyGroups = useMemo(
    () =>
      Object.entries(germanyCounts)
        .filter(([, count]) => count > 0)
        .sort(
          ([firstGroup, firstCount], [secondGroup, secondCount]) =>
            secondCount - firstCount ||
            firstGroup.localeCompare(secondGroup, "de"),
        ),
    [germanyCounts],
  );

  const sortedForeignGroups = useMemo(
    () =>
      Object.entries(foreignCounts)
        .filter(([, count]) => count > 0)
        .sort(
          ([firstGroup, firstCount], [secondGroup, secondCount]) =>
            secondCount - firstCount ||
            firstGroup.localeCompare(secondGroup, "de"),
        ),
    [foreignCounts],
  );

  const sortedNatureGroups = useMemo(
    () =>
      Object.entries(natureCounts)
        .filter(([, count]) => count > 0)
        .sort(
          ([firstGroup, firstCount], [secondGroup, secondCount]) =>
            secondCount - firstCount ||
            firstGroup.localeCompare(secondGroup, "de"),
        ),
    [natureCounts],
  );

  const sortedThemeGroups = useMemo(
    () =>
      Object.entries(activeThemeView ? themeCounts[activeThemeView] : {})
        .filter(([, count]) => count > 0)
        .sort(
          ([firstGroup, firstCount], [secondGroup, secondCount]) =>
            secondCount - firstCount ||
            firstGroup.localeCompare(secondGroup, "de"),
        ),
    [activeThemeView, themeCounts],
  );
  const allThemeCount = sortedThemeGroups.reduce(
    (total, [, count]) => total + count,
    0,
  );

  const allCategoryCount = Object.values(categoryCounts).reduce(
    (total, count) => total + count,
    0,
  );
  const allEraCount = Object.values(eraCounts).reduce(
    (total, count) => total + count,
    0,
  );
  const allGermanyCount = Object.values(germanyCounts).reduce(
    (total, count) => total + count,
    0,
  );
  const allForeignCount = Object.values(foreignCounts).reduce(
    (total, count) => total + count,
    0,
  );
  const allNatureCount = Object.values(natureCounts).reduce(
    (total, count) => total + count,
    0,
  );

  const handleViewModeChange = (mode: ViewMode) => {
    onFilterChange({
      ...filters,
      viewMode: mode,
      genderFilter: mode === "gender" ? filters.genderFilter : "all",
      categoryFilters:
        mode === "gender" || mode === "era" ? filters.categoryFilters : [],
      eraFilter: mode === "era" ? filters.eraFilter : "all",
      placeFilters:
        (mode === "germany" || mode === "foreign") &&
        mode === filters.viewMode
          ? filters.placeFilters
          : [],
      natureFilters:
        mode === "nature" && mode === filters.viewMode
          ? filters.natureFilters
          : [],
      themeFilters:
        isThemeView(mode) && mode === filters.viewMode
          ? filters.themeFilters
          : [],
      showAllStreets:
        mode === "unclassified" ||
        mode === "nature" ||
        mode === "villages" ||
        isThemeView(mode)
          ? false
          : filters.showAllStreets,
    });
  };

  const handleGenderChange = (gender: PersonGender | "all") => {
    onFilterChange({ ...filters, genderFilter: gender });
  };

  const handleCategoryChange = (category: StreetCategory) => {
    const categoryFilters = filters.categoryFilters.includes(category)
      ? filters.categoryFilters.filter(
          (selectedCategory) => selectedCategory !== category,
        )
      : [...filters.categoryFilters, category];

    onFilterChange({ ...filters, categoryFilters });
  };

  const handleAllCategoriesChange = () => {
    onFilterChange({ ...filters, categoryFilters: [] });
  };

  const handleEraChange = (era: HistoricalEra | "all") => {
    onFilterChange({ ...filters, eraFilter: era });
  };

  const handlePlaceChange = (place: string) => {
    const placeFilters = filters.placeFilters.includes(place)
      ? filters.placeFilters.filter((selectedPlace) => selectedPlace !== place)
      : [...filters.placeFilters, place];

    onFilterChange({ ...filters, placeFilters });
  };

  const handleAllPlacesChange = () => {
    onFilterChange({ ...filters, placeFilters: [] });
  };

  const handleNatureChange = (natureGroup: string) => {
    const natureFilters = filters.natureFilters.includes(natureGroup)
      ? filters.natureFilters.filter(
          (selectedNatureGroup) => selectedNatureGroup !== natureGroup,
        )
      : [...filters.natureFilters, natureGroup];

    onFilterChange({ ...filters, natureFilters });
  };

  const handleAllNatureChange = () => {
    onFilterChange({ ...filters, natureFilters: [] });
  };

  const handleThemeChange = (themeGroup: string) => {
    const themeFilters = filters.themeFilters.includes(themeGroup)
      ? filters.themeFilters.filter((selected) => selected !== themeGroup)
      : [...filters.themeFilters, themeGroup];

    onFilterChange({ ...filters, themeFilters });
  };

  const handleAllThemeChange = () => {
    onFilterChange({ ...filters, themeFilters: [] });
  };

  const handleShowAllChange = (show: boolean) => {
    onFilterChange({ ...filters, showAllStreets: show });
  };

  return (
    <div className={`legend ${isExpanded ? "expanded" : "collapsed"}`}>
      <button
        className="legend-toggle"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-label={isExpanded ? "Legende einklappen" : "Legende ausklappen"}
      >
        <span className="legend-title">Legende</span>
        <span className="legend-icon">{isExpanded ? "−" : "+"}</span>
      </button>

      {isExpanded && (
        <div className="legend-content">
          <div className="legend-view-toggle">
            <div className="legend-toggle-group">
              <button
                type="button"
                className={`toggle-button ${filters.viewMode === "gender" ? "active" : ""}`}
                onClick={() => handleViewModeChange("gender")}
              >
                Personen
              </button>
              <button
                type="button"
                className={`toggle-button ${filters.viewMode === "era" ? "active" : ""}`}
                onClick={() => handleViewModeChange("era")}
              >
                Epoche
              </button>
              <button
                type="button"
                className={`toggle-button ${filters.viewMode === "germany" ? "active" : ""}`}
                onClick={() => handleViewModeChange("germany")}
              >
                Deutschland
              </button>
              <button
                type="button"
                className={`toggle-button ${filters.viewMode === "foreign" ? "active" : ""}`}
                onClick={() => handleViewModeChange("foreign")}
              >
                Europa
              </button>
            </div>
            <details className="legend-more" open={isVillageView || undefined}>
              <summary
                className={`toggle-button ${filters.viewMode === "nature" || activeThemeView || isVillageView || filters.viewMode === "unclassified" ? "active" : ""}`}
                aria-disabled={isVillageView || undefined}
                onClick={(event) => {
                  if (isVillageView) event.preventDefault();
                }}
              >
                Mehr
              </summary>
              <div className="legend-toggle-group">
                <button
                  type="button"
                  className={`toggle-button ${filters.viewMode === "nature" ? "active" : ""}`}
                  onClick={() => handleViewModeChange("nature")}
                >
                  Tiere & Pflanzen
                </button>
                {(Object.keys(THEME_VIEW_LABELS) as ThemeViewMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`toggle-button ${filters.viewMode === mode ? "active" : ""}`}
                    onClick={() => handleViewModeChange(mode)}
                  >
                    {THEME_VIEW_LABELS[mode]}
                  </button>
                ))}
                <button
                  type="button"
                  className={`toggle-button ${isVillageView ? "active" : ""}`}
                  onClick={() => handleViewModeChange("villages")}
                >
                  Alte Dorfkerne
                </button>
                <button
                  type="button"
                  className={`toggle-button ${filters.viewMode === "unclassified" ? "active" : ""}`}
                  onClick={() => handleViewModeChange("unclassified")}
                >
                  Unklassifiziert
                </button>
              </div>
            </details>
          </div>

          {filters.viewMode === "gender" ? (
            <section className="legend-section">
              <h3>Personen</h3>
              <div className="legend-options">
                <label className="legend-option">
                  <input
                    type="radio"
                    name="gender"
                    checked={filters.genderFilter === "all"}
                    onChange={() => handleGenderChange("all")}
                  />
                  <span>
                    Alle <span className="count">({stats.namedAfterPerson})</span>
                  </span>
                </label>
                <label className="legend-option">
                  <input
                    type="radio"
                    name="gender"
                    checked={filters.genderFilter === "female"}
                    onChange={() => handleGenderChange("female")}
                  />
                  <span
                    className="color-indicator"
                    style={{ backgroundColor: COLORS.female }}
                  />
                  <span>
                    Weiblich <span className="count">({stats.female})</span>
                  </span>
                </label>
                <label className="legend-option">
                  <input
                    type="radio"
                    name="gender"
                    checked={filters.genderFilter === "male"}
                    onChange={() => handleGenderChange("male")}
                  />
                  <span
                    className="color-indicator"
                    style={{ backgroundColor: COLORS.male }}
                  />
                  <span>
                    Männlich <span className="count">({stats.male})</span>
                  </span>
                </label>
              </div>
            </section>
          ) : filters.viewMode === "era" ? (
            <section className="legend-section">
              <h3>Epoche</h3>
              <div className="legend-options">
                <label className="legend-option">
                  <input
                    type="radio"
                    name="era"
                    checked={filters.eraFilter === "all"}
                    onChange={() => handleEraChange("all")}
                  />
                  <span>
                    Alle <span className="count">({allEraCount})</span>
                  </span>
                </label>
                {sortedEras.map(({ key, label, count, color }) => (
                  <label key={key} className="legend-option">
                    <input
                      type="radio"
                      name="era"
                      checked={filters.eraFilter === key}
                      onChange={() => handleEraChange(key)}
                    />
                    <span
                      className="color-indicator"
                      style={{ backgroundColor: color }}
                    />
                    <span>
                      {label} <span className="count">({count})</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          ) : filters.viewMode === "germany" ? (
            <section className="legend-section">
              <h3>Deutschland</h3>
              <div className="legend-options">
                <label className="legend-option">
                  <input
                    type="checkbox"
                    checked={filters.placeFilters.length === 0}
                    onChange={handleAllPlacesChange}
                  />
                  <span>
                    Alle <span className="count">({allGermanyCount})</span>
                  </span>
                </label>
                {sortedGermanyGroups.map(([group, count]) => (
                  <label key={group} className="legend-option">
                    <input
                      type="checkbox"
                      checked={filters.placeFilters.includes(group)}
                      onChange={() => handlePlaceChange(group)}
                    />
                    <span
                      className="color-indicator"
                      style={{ backgroundColor: getPlaceGroupColor(group) }}
                    />
                    <span>
                      {group} <span className="count">({count})</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          ) : filters.viewMode === "foreign" ? (
            <section className="legend-section">
              <h3>Europa</h3>
              <div className="legend-options">
                <label className="legend-option">
                  <input
                    type="checkbox"
                    checked={filters.placeFilters.length === 0}
                    onChange={handleAllPlacesChange}
                  />
                  <span>
                    Alle <span className="count">({allForeignCount})</span>
                  </span>
                </label>
                {sortedForeignGroups.map(([group, count]) => (
                  <label key={group} className="legend-option">
                    <input
                      type="checkbox"
                      checked={filters.placeFilters.includes(group)}
                      onChange={() => handlePlaceChange(group)}
                    />
                    <span
                      className="color-indicator"
                      style={{ backgroundColor: getPlaceGroupColor(group) }}
                    />
                    <span>
                      {group} <span className="count">({count})</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          ) : filters.viewMode === "nature" ? (
            <section className="legend-section">
              <h3>Tiere & Pflanzen</h3>
              <div className="legend-options">
                <label className="legend-option">
                  <input
                    type="checkbox"
                    checked={filters.natureFilters.length === 0}
                    onChange={handleAllNatureChange}
                  />
                  <span>
                    Alle <span className="count">({allNatureCount})</span>
                  </span>
                </label>
                {sortedNatureGroups.map(([group, count]) => (
                  <label key={group} className="legend-option">
                    <input
                      type="checkbox"
                      checked={filters.natureFilters.includes(group)}
                      onChange={() => handleNatureChange(group)}
                    />
                    <span
                      className="color-indicator"
                      style={{ backgroundColor: getPlaceGroupColor(group) }}
                    />
                    <span>
                      {group} <span className="count">({count})</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          ) : activeThemeView ? (
            <section className="legend-section">
              <h3>{THEME_VIEW_LABELS[activeThemeView]}</h3>
              <div className="legend-options">
                <label className="legend-option">
                  <input
                    type="checkbox"
                    checked={filters.themeFilters.length === 0}
                    onChange={handleAllThemeChange}
                  />
                  <span>
                    Alle <span className="count">({allThemeCount})</span>
                  </span>
                </label>
                {sortedThemeGroups.map(([group, count]) => (
                  <label key={group} className="legend-option">
                    <input
                      type="checkbox"
                      checked={filters.themeFilters.includes(group)}
                      onChange={() => handleThemeChange(group)}
                    />
                    <span
                      className="color-indicator"
                      style={{ backgroundColor: getThemeGroupColor(group) }}
                    />
                    <span>
                      {group} <span className="count">({count})</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          ) : (
            <section className="legend-section">
              <h3>{isVillageView ? "Alte Dorfkerne" : "Unklassifiziert"}</h3>
              <p className="legend-description">
                {isVillageView && (
                  <span
                    className="color-indicator"
                    style={{
                      backgroundColor: getPlaceGroupColor("Alte Dorfkerne"),
                    }}
                  />
                )}
                {listedStreets.length}{" "}
                {isVillageView
                  ? "Straßen an alten Dorfkernen"
                  : "Straßen ohne Zuordnung"}
              </p>
              {isVillageView && (
                <div className="legend-boundary-note">
                  <p className="legend-boundary-key">
                    <span
                      className="legend-boundary-swatch"
                      style={{ borderColor: VILLAGE_BOUNDARY_COLOR }}
                      aria-hidden="true"
                    />
                    Geschützter Dorfkern
                  </p>
                  <p className="legend-description">
                    Schutzgebietsgrenzen für {PROTECTED_VILLAGE_NAMES.size} der{" "}
                    {listedStreets.length} Dorfkerne, keine historischen Ortsgrenzen.
                    Nicht zugeordnete Dorfkerne bleiben ohne Umriss.
                    Bei Straßenauswahl wird der zugehörige Umriss rot hervorgehoben.
                  </p>
                  <p className="legend-boundary-source">
                    Quelle:{" "}
                    <a
                      href={VILLAGE_BOUNDARY_SOURCE_PAGE}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={VILLAGE_BOUNDARY_ATTRIBUTION}
                    >
                      Landeshauptstadt Dresden, Erhaltungssatzungen
                    </a>{" "}
                    ·{" "}
                    <a
                      href={VILLAGE_BOUNDARY_LICENSE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      dl-de/by-2-0
                    </a>{" "}
                    (bearbeitete Auswahl)
                  </p>
                </div>
              )}

            </section>
          )}

          {filters.viewMode !== "germany" &&
            filters.viewMode !== "foreign" &&
            filters.viewMode !== "nature" &&
            !activeThemeView &&
            filters.viewMode !== "villages" &&
            filters.viewMode !== "unclassified" && (
            <section className="legend-section">
              <h3>Kategorie</h3>
            <div className="legend-options">
              <label className="legend-option">
                <input
                  type="checkbox"
                  checked={filters.categoryFilters.length === 0}
                  onChange={handleAllCategoriesChange}
                />
                <span>
                  Alle <span className="count">({allCategoryCount})</span>
                </span>
              </label>
              {sortedCategories.map(({ key, label, count }) => (
                <label
                  key={key}
                  className={`legend-option${count === 0 ? " disabled" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={filters.categoryFilters.includes(key)}
                    onChange={() => handleCategoryChange(key)}
                    disabled={count === 0}
                  />
                  <span>
                    {label} <span className="count">({count})</span>
                  </span>
                </label>
              ))}
            </div>
            </section>
          )}

          {!hasStreetSummary && filters.viewMode !== "nature" && !activeThemeView && (
            <section className="legend-section">
              <label className="legend-option">
                <input
                  type="checkbox"
                  checked={filters.showAllStreets}
                  onChange={(e) => handleShowAllChange(e.target.checked)}
                />
                <span>Alle Straßen anzeigen</span>
              </label>
            </section>
          )}

          <section className="legend-section" aria-labelledby="legend-streets-title">
            <h3 id="legend-streets-title">
              Straßen {!hasStreetSummary && <span className="count">({listedStreets.length})</span>}
            </h3>
            {listedStreets.length === 0 ? (
              <p className="legend-description">Keine Straßen für diese Auswahl.</p>
            ) : (
              <div className="legend-street-list">
                {listedStreets.map((street) => (
                  <button
                    key={street.strIdent}
                    type="button"
                    className={`legend-street${
                      selectedStreetId === street.strIdent ? " active" : ""
                    }`}
                    aria-pressed={selectedStreetId === street.strIdent}
                    onClick={() => onStreetSelect(street)}
                  >
                    {street.name}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="legend-section">
            <fieldset className="theme-picker">
              <legend>Darstellung</legend>
              <div className="legend-toggle-group">
                {([
                  ["system", "System"],
                  ["light", "Hell"],
                  ["dark", "Dunkel"],
                ] as const).map(([value, label]) => (
                  <label key={value} className="theme-option">
                    <input
                      type="radio"
                      name="theme"
                      value={value}
                      checked={themePreference === value}
                      onChange={() => onThemeChange(value)}
                    />
                    <span className="toggle-button">{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button className="about-button" onClick={onAboutClick}>
              Über das Projekt
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
