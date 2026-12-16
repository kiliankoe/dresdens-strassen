import { useMemo, useState } from "react";
import type {
  FilterState,
  HistoricalEra,
  StreetCategory,
  ViewMode,
} from "../lib/types";
import {
  CATEGORY_LABELS,
  COLORS,
  ERA_COLORS,
  ERA_LABELS,
  ERA_ORDER,
  getPlaceGroupColor,
} from "../lib/types";

interface LegendProps {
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
  placeCounts: Record<string, number>;
  unclassifiedCount: number;
  onAboutClick: () => void;
}

const getInitialExpandedState = () => {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 768px)").matches;
};

export function Legend({
  filters,
  onFilterChange,
  stats,
  categoryCounts,
  eraCounts,
  placeCounts,
  unclassifiedCount,
  onAboutClick,
}: LegendProps) {
  const [isExpanded, setIsExpanded] = useState(getInitialExpandedState);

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

  const sortedPlaceGroups = useMemo(
    () =>
      Object.entries(placeCounts)
        .filter(([, count]) => count > 0)
        .sort(
          ([firstGroup, firstCount], [secondGroup, secondCount]) =>
            secondCount - firstCount ||
            firstGroup.localeCompare(secondGroup, "de"),
        ),
    [placeCounts],
  );

  const handleViewModeChange = (mode: ViewMode) => {
    onFilterChange({
      ...filters,
      viewMode: mode,
      genderFilter: mode === "gender" ? filters.genderFilter : "all",
      categoryFilter:
        mode === "place" || mode === "unclassified"
          ? "all"
          : filters.categoryFilter,
      eraFilter: mode === "era" ? filters.eraFilter : "all",
      placeFilters: mode === "place" ? filters.placeFilters : [],
      showAllStreets: mode === "unclassified" ? false : filters.showAllStreets,
    });
  };

  const handleGenderChange = (gender: "all" | "female" | "male") => {
    onFilterChange({ ...filters, genderFilter: gender });
  };

  const handleCategoryChange = (category: StreetCategory | "all") => {
    onFilterChange({ ...filters, categoryFilter: category });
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
                Geschlecht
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
                className={`toggle-button ${filters.viewMode === "place" ? "active" : ""}`}
                onClick={() => handleViewModeChange("place")}
              >
                Herkunft
              </button>
              <button
                type="button"
                className={`toggle-button ${filters.viewMode === "unclassified" ? "active" : ""}`}
                onClick={() => handleViewModeChange("unclassified")}
              >
                Unklassifiziert
              </button>
            </div>
          </div>

          {filters.viewMode === "gender" ? (
            <section className="legend-section">
              <h3>Geschlecht</h3>
              <div className="legend-options">
                <label className="legend-option">
                  <input
                    type="radio"
                    name="gender"
                    checked={filters.genderFilter === "all"}
                    onChange={() => handleGenderChange("all")}
                  />
                  <span>Alle</span>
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
                  <span>Alle</span>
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
          ) : filters.viewMode === "place" ? (
            <section className="legend-section">
              <h3>Herkunft</h3>
              <div className="legend-options">
                <label className="legend-option">
                  <input
                    type="checkbox"
                    checked={filters.placeFilters.length === 0}
                    onChange={handleAllPlacesChange}
                  />
                  <span>Alle</span>
                </label>
                {sortedPlaceGroups.map(([group, count]) => (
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
          ) : (
            <section className="legend-section">
              <h3>Unklassifiziert</h3>
              <p className="legend-description">
                {unclassifiedCount} Straßen ohne Personen- oder Ortszuordnung
              </p>
            </section>
          )}

          {filters.viewMode !== "place" &&
            filters.viewMode !== "unclassified" && (
            <section className="legend-section">
              <h3>Kategorie</h3>
            <div className="legend-options">
              <label className="legend-option">
                <input
                  type="radio"
                  name="category"
                  checked={filters.categoryFilter === "all"}
                  onChange={() => handleCategoryChange("all")}
                />
                <span>Alle</span>
              </label>
              {sortedCategories.map(({ key, label, count }) => (
                <label
                  key={key}
                  className={`legend-option${count === 0 ? " disabled" : ""}`}
                >
                  <input
                    type="radio"
                    name="category"
                    checked={filters.categoryFilter === key}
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

          <section className="legend-section">
            {filters.viewMode !== "unclassified" && (
              <label className="legend-option">
                <input
                  type="checkbox"
                  checked={filters.showAllStreets}
                  onChange={(e) => handleShowAllChange(e.target.checked)}
                />
                <span>Alle Straßen anzeigen</span>
              </label>
            )}
            <button className="about-button" onClick={onAboutClick}>
              Über das Projekt
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
