# Dresdens Straßen

Visualisierung und Analyse von Straßendaten in Dresden, basierend auf Daten aus dem [OpenData-Portal](https://opendata.dresden.de) der Stadt Dresden.

Unter **Mehr → Alte Dorfkerne** werden Straßen wie Altgorbitz, Altgompitz und Altgruna zusammengefasst. Die aus dem Straßennamen abgeleiteten Zuordnungen stehen mit stabiler Straßen-ID in `src/lib/village-data.ts`. Nicht jeder Name mit „Alt“ bezeichnet einen Dorfkern; weitere Einträge werden deshalb gezielt ergänzt, nicht automatisch über ein Namenspräfix.

Die Daten in diesem Repo werden wöchentlich per GitHub Action aus dem WFS der Stadt aktualisiert. Damit hier wirklich nur Änderungen an den Straßendaten getracked werden, werden noch sich öfter ändernde Metadaten (`fme_transfer_date` und `id`) entfernt, siehe `scripts/format-streets.ts`.
