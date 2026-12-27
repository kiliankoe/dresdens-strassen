# Classification candidates

These TSV files pre-sort streets from the remaining unclassified candidate list into likely thematic groups. They are **not classifications**: a name can match a pattern for unrelated reasons, especially place names that contain an animal, plant, or landscape term.

Each file has three tab-separated columns:

```text
Straßenschlüssel	Straßenname	Anzahl Segmente
```

The source list excludes streets already classified as people (WFS and `src/lib/person-data.ts`), German places, European places, Dresden localities, animals, plants, old village centres, or themes (`src/lib/theme-data.ts`), and excludes descriptive prepositional street names. It is generated with `scripts/unclassified-place-street-directory.jq`.

Review every row before adding it to an annotation table. In particular, do not infer an animal category from town names such as `Bärensteiner Straße` or `Hirschfelder Straße`, and do not read `Heide` as the plant: in Dresden it almost always refers to the Dresdner Heide forest.

Names deliberately left unclassified after the December 2026 flora/fauna review: Altstadt names that likely derive from house signs or inns (`Liliengasse`, `Rosmaringasse`, `Feigengasse`, `Palmstraße`, `Löwenstraße`, `Weintraubenstraße`, `Hechtstraße`), land-use names (`Alte Kirschplantage`, `Rosenschulweg`, `Grasweg`), field names (`Tännicht…`, `Dörnichtweg`, `Eichigtweg`), the Dresdner Heide junction `Gänsefuß`, and the idiom `Katzensprung`. (`Drachenschlucht`, `Nixenweg` and `Gnomenstieg` were later added to the Stadtgeschichte theme.)

Names deliberately left out of the December 2026 theme review: unverified hills (`Katzsteinstraße`, `Kleinsteinstraße`, `Kohlbergstraße`, `Spitzbergstraße`, `Wachbergstraße`, `Hutbergstraße`, `Oltersteinweg`, `Staffelsteinstraße`, `Scharfensteinstraße`), generic hill or field names (`Hausberg…`, `Herrenberg…`, `Osterberg…`, `Schulberg`), `Saarstraße`/`Saarplatz` (river or territory), `Sudetenstraße`, multi-country regions (`Lausitzer Straße`, `Schlesischer Platz`), `Schweizstraße` (country or Sächsische Schweiz), `Rütlistraße`, `Koreanischer Platz`, and buildings whose namesake is unclear (`Menageriestraße`, `Orangeriestraße`, `Zirkusstraße`, `Kurhausstraße`).
