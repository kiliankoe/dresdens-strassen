interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: {
    total: number;
    namedAfterPerson: number;
  };
  lastUpdated: string | null;
}

export function AboutModal({
  isOpen,
  onClose,
  stats,
  lastUpdated,
}: AboutModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button
          className="modal-close"
          onClick={onClose}
          aria-label="Schließen"
        >
          ×
        </button>

        <h1>Über das Projekt</h1>

        <p>
          Das hier ist ein Projekt von{" "}
          <a href="https://github.com/technocidal">technocidal</a>. Ich war
          neugierig, wie viele von Leipzigs Straßen nach Personen benannt sind.
        </p>

        <p>
          Diese Visualisierung basiert auf Daten aus dem{" "}
          <a href="https://opendata.leipzig.de">OpenData-Portal</a> der Stadt
          Leipzig: dem Datensatz{" "}
          <a href="https://opendata.leipzig.de/dataset/strassennetz-stadt-leipzig">
            Straßennetz, Stadt Leipzig
          </a>{" "}
          (Straßengeometrie) und dem{" "}
          <a href="https://opendata.leipzig.de/dataset/strassennamensverzeichnis">
            Straßennamensverzeichnis mit Erläuterungen
          </a>{" "}
          (Benennungsgründe und Personenbezüge).
        </p>

        <p>
          Kartendaten werden freundlicherweise von{" "}
          <a href="https://openfreemap.org/">OpenFreeMap</a> bereitgestellt,
          dankeschön! 🫶
        </p>

        <p>
          Der Quelltext der Seite liegt auf{" "}
          <a href="https://github.com/technocidal/leipzig-strassen">GitHub</a>.
        </p>

        <div className="modal-stats">
          <p>{stats.total} Straßen insgesamt</p>
          <p>{stats.namedAfterPerson} nach Personen benannt</p>
          <br />
          {lastUpdated && (
            <p>
              Stand:{" "}
              {new Date(lastUpdated).toLocaleDateString("de-DE", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
