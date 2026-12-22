import type { StreetProperties } from "../lib/types";
import {
  CATEGORY_LABELS,
  COLORS,
  ERA_COLORS,
  ERA_LABELS,
  PLACE_CLASSIFICATION_CONFIDENCE_LABELS,
  PLACE_CLASSIFICATION_METHOD_LABELS,
} from "../lib/types";

interface InfoPanelProps {
  street: StreetProperties | null;
  onClose: () => void;
}

export function InfoPanel({ street, onClose }: InfoPanelProps) {
  if (!street) return null;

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
        <p className="info-panel-description">
          Namensort: {street.placeName} · {street.placeGroup}
          {street.placeClassificationMethod &&
            street.placeClassificationConfidence && (
              <>
                <br />
                Zuordnung: {" "}
                {
                  PLACE_CLASSIFICATION_METHOD_LABELS[
                    street.placeClassificationMethod
                  ]
                }{" "}
                ({" "}
                {
                  PLACE_CLASSIFICATION_CONFIDENCE_LABELS[
                    street.placeClassificationConfidence
                  ]
                }
                )
              </>
            )}
        </p>
      )}

      {street.animal && street.animalGroup && (
        <p className="info-panel-description">
          Tier: {street.animal} · {street.animalGroup}
          {street.animalClassificationMethod &&
            street.animalClassificationConfidence && (
              <>
                <br />
                Zuordnung: {" "}
                {
                  PLACE_CLASSIFICATION_METHOD_LABELS[
                    street.animalClassificationMethod
                  ]
                }{" "}
                ({" "}
                {
                  PLACE_CLASSIFICATION_CONFIDENCE_LABELS[
                    street.animalClassificationConfidence
                  ]
                }
                )
              </>
            )}
        </p>
      )}

      {street.plant && street.plantGroup && (
        <p className="info-panel-description">
          Pflanze: {street.plant} · {street.plantGroup}
          {street.plantClassificationMethod &&
            street.plantClassificationConfidence && (
              <>
                <br />
                Zuordnung: {" "}
                {
                  PLACE_CLASSIFICATION_METHOD_LABELS[
                    street.plantClassificationMethod
                  ]
                }{" "}
                ({" "}
                {
                  PLACE_CLASSIFICATION_CONFIDENCE_LABELS[
                    street.plantClassificationConfidence
                  ]
                }
                )
              </>
            )}
        </p>
      )}

      {street.villageName && (
        <p className="info-panel-description">
          Alter Dorfkern: {street.villageName}
          {street.villageClassificationMethod &&
            street.villageClassificationConfidence && (
              <>
                <br />
                Zuordnung:{" "}
                {
                  PLACE_CLASSIFICATION_METHOD_LABELS[
                    street.villageClassificationMethod
                  ]
                }{" "}
                ({PLACE_CLASSIFICATION_CONFIDENCE_LABELS[
                  street.villageClassificationConfidence
                ]})
              </>
            )}
        </p>
      )}

      {!street.person && (
        <p className="info-panel-no-person">
          Diese Straße ist nicht nach einer Person benannt.
        </p>
      )}
    </div>
  );
}
