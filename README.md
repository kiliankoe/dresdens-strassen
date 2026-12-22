# Dresdens Straßen

Visualisierung und Analyse von Straßendaten in Dresden, basierend auf Daten aus dem [OpenData-Portal](https://opendata.dresden.de) der Stadt Dresden.

Ortsbezüge werden gezielt über stabile Straßen-IDs in `src/lib/place-data.ts` ergänzt. Deutsche Orte sind nach Bundesland gruppiert, Dresdner Ortsteile und historische lokale Orte unter **Dresden**. [Hinweise zu Namensherkunft, Ausnahmen und Quellen](data/place-annotations.README.md).

Unter **Mehr → Alte Dorfkerne** werden Straßen wie Altgorbitz, Altgompitz und Altgruna zusammengefasst. Die aus dem Straßennamen abgeleiteten Zuordnungen stehen mit stabiler Straßen-ID in `src/lib/village-data.ts`. Nicht jeder Name mit „Alt“ bezeichnet einen Dorfkern; weitere Einträge werden deshalb gezielt ergänzt, nicht automatisch über ein Namenspräfix.

In dieser Ansicht markieren gestrichelte Umrisse zusätzlich **geschützte Dorfkerne** aus Dresdens Erhaltungssatzungen. Der lokale GeoJSON-Datensatz enthält 33 Schutzgebiete für 34 der 50 zugeordneten Dorfkerne. Die Umrisse sind keine historischen Orts- oder Gemarkungsgrenzen; für nicht zugeordnete Dorfkerne wird kein Ersatzumriss angezeigt. Bei Auswahl einer Straße wird ihr zugeordneter Schutzgebietsumriss zusammen mit der Straße rot hervorgehoben. [Quelle, Lizenz, Zuordnungen und Datenpflege](data/village-boundaries.README.md). Manuell aktualisieren: `pnpm refresh:village-boundaries`.

Die aktuelle Ansicht, ihre Filter und die ausgewählte Straße stehen in der URL. Beispielsweise öffnet `?view=villages&street=13099` die Dorfkernansicht mit Altgorbitz. Straßen werden über ihre stabile ID referenziert. Links lassen sich teilen und neu laden; Zurück/Vorwärts stellt vorherige Auswahlen wieder her. Standardwerte werden weggelassen. Weitere Filter verwenden `gender`, `category`, `era`, `place`, `nature` und `all=1`; Mehrfachauswahlen wiederholen den jeweiligen Parameter.

Straßen und Schutzgebietsgrenzen werden wöchentlich per GitHub Action aktualisiert. Damit hier wirklich nur Änderungen an den Straßendaten getracked werden, werden noch sich öfter ändernde Metadaten (`fme_transfer_date` und `id`) entfernt, siehe `scripts/format-streets.ts`.
