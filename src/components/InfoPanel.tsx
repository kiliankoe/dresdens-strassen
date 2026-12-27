import { getSourceLabel, getStreetTriviaLink } from "../lib/street-links";
import { listStreetTaxonomies } from "../lib/data";
import type { StreetProperties, ViewMode } from "../lib/types";
import {
  CATEGORY_LABELS,
  COLORS,
  ERA_COLORS,
  ERA_LABELS,
  THEME_VIEW_LABELS,
} from "../lib/types";
import {
  getVillageBoundaryAreas,
  getVillageBoundaryMapUrl,
  getVillageBoundarySourceUrl,
  VILLAGE_BOUNDARY_ATTRIBUTION,
  VILLAGE_BOUNDARY_LICENSE_URL,
} from "../lib/village-boundaries";

interface InfoPanelProps {
  street: StreetProperties | null;
  onClose: () => void;
  viewMode?: ViewMode;
}

export function InfoPanel({ street, onClose, viewMode = "all" }: InfoPanelProps) {
  if (!street) return null;

  const taxonomies = listStreetTaxonomies(street, viewMode);
  const triviaLink = street.routeCode ? null : getStreetTriviaLink(street);
  const villageBoundaries = street.villageName
    ? getVillageBoundaryAreas(street.villageName)
    : [];
  const genderColor =
    street.isFemale === true
      ? COLORS.female
      : street.isFemale === false
        ? COLORS.male
        : COLORS.neutral;

  const genderLabel =
    street.isFemale === true
      ? "Weiblich"
      : street.isFemale === false
        ? "Männlich"
        : null;

  return (
    <div className="info-panel">
      <button
        className="info-panel-close"
        onClick={onClose}
        aria-label="Schließen"
      >
        ×
      </button>

      <h2 className="info-panel-title">{street.name}</h2>
      <ul className="info-panel-taxonomies" aria-label="Taxonomien und Kategorien">
        {taxonomies.map(({ view, taxonomy, category, color }, index) => (
          <li key={view} className="info-panel-taxonomy">
            <span className="color-indicator" style={{ backgroundColor: color }} aria-hidden="true" />
            <span><strong>{taxonomy}</strong> · {category}</span>
            {index === 0 && taxonomies.length > 1 && <span className="info-panel-taxonomy-map">Kartenfarbe</span>}
          </li>
        ))}
      </ul>
      {triviaLink && (
        <p className="info-panel-trivia">
          <a
            href={triviaLink.url}
            title={triviaLink.title}
            target="_blank"
            rel="noopener noreferrer"
          >
            {triviaLink.label}
          </a>
        </p>
      )}

      {street.person && (
        <div className="info-panel-person">
          <h3>{street.person}</h3>

          {street.description && (
            <p className="info-panel-description">{street.description}</p>
          )}

          {(street.birthYear || street.deathYear) && (
            <span className="info-panel-years">
              {street.birthYear && `* ${street.birthYear}`}
              {street.birthYear && street.deathYear && " – "}
              {street.deathYear && `† ${street.deathYear}`}
              {street.deathNote && ` (${street.deathNote})`}
            </span>
          )}

          <div className="info-panel-meta">
            {genderLabel && (
              <span
                className="info-panel-gender"
                style={{ backgroundColor: genderColor }}
              >
                {genderLabel}
              </span>
            )}

            {street.era && street.era !== "unknown" && (
              <span
                className="info-panel-era"
                style={{ backgroundColor: ERA_COLORS[street.era] }}
              >
                {ERA_LABELS[street.era]}
              </span>
            )}

            {street.category && (
              <span className="info-panel-category">
                {CATEGORY_LABELS[street.category]}
              </span>
            )}
          </div>
        </div>
      )}

      {street.placeName && street.placeGroup && (
        <div className="info-panel-place">
          <p className="info-panel-description">
            Namensort: {street.placeName} · {street.placeGroup}

          </p>
          {street.placeEvidence && (
            <section className="info-panel-evidence">
              <h3>
                {street.placeEvidence.assessment === "documented"
                  ? "Belege zur Zuordnung"
                  : "Quellen und Unsicherheit"}
              </h3>
              <ul>
                {street.placeEvidence.sources.map((source) => (
                  <li key={source.url}>
                    <a
                      href={source.url}
                      title={source.title}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {getSourceLabel(source.url)}
                    </a>
                    <p>{source.note}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {street.animal && street.animalGroup && (
        <p className="info-panel-description">
          Tier: {street.animal} · {street.animalGroup}
        </p>
      )}

      {street.plant && street.plantGroup && (
        <p className="info-panel-description">
          Pflanze: {street.plant} · {street.plantGroup}
        </p>
      )}

      {street.themeView && street.themeSubject && street.themeGroup && (
        <p className="info-panel-description">
          {THEME_VIEW_LABELS[street.themeView]}: {street.themeSubject} ·{" "}
          {street.themeGroup}
        </p>
      )}

      {street.villageName && (
        <div className="info-panel-village">
          <p className="info-panel-description">
            Alter Dorfkern: {street.villageName}
          </p>
          {villageBoundaries.length > 0 && (
            <section className="info-panel-evidence">
              <h3>Quellen zum Umriss</h3>
              <ul>
                {villageBoundaries.map((area) => (
                  <li key={area.ordinanceId}>
                    <a
                      href={getVillageBoundarySourceUrl(area.ordinanceId)}
                      title={`GeoJSON-Quelldatensatz: ${area.name} (${area.ordinanceId}). ${VILLAGE_BOUNDARY_ATTRIBUTION}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Landeshauptstadt Dresden
                    </a>
                    <p>{area.name} · {area.ordinanceId} (GeoJSON)</p>
                  </li>
                ))}
                <li>
                  <a
                    href={getVillageBoundaryMapUrl(street.name)}
                    title={`Erhaltungssatzungen bei ${street.name} im Themenstadtplan Dresden`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Themenstadtplan
                  </a>
                  <p>Der Themenstadtplan wird zur Verfügung gestellt von www.dresden.de.</p>
                </li>
                <li>
                  <a
                    href={VILLAGE_BOUNDARY_LICENSE_URL}
                    title="Datenlizenz Deutschland – Namensnennung – Version 2.0; bearbeitete Auswahl historischer Dorfkerne"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    dl-de/by-2-0
                  </a>
                </li>
              </ul>
              <p>Erhaltungssatzungen: Schutzgebietsgrenzen, keine historischen Ortsgrenzen.</p>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
