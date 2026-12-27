# Classification candidates

These TSV files pre-sort streets from the remaining unclassified candidate list into likely thematic groups. They are **not classifications**: a name can match a pattern for unrelated reasons, especially place names that contain an animal, plant, or landscape term.

Each file has three tab-separated columns:

```text
Straßenschlüssel	Straßenname	Anzahl Segmente
```

The source list excludes streets already classified as people, German places, European places, Dresden localities, animals, plants, or old village centres, and excludes descriptive prepositional street names. It is generated with `scripts/unclassified-place-street-directory.jq`.

Review every row before adding it to an annotation table. In particular, do not infer an animal category from town names such as `Bärensteiner Straße` or `Hirschfelder Straße`, and do not read `Heide` as the plant: in Dresden it almost always refers to the Dresdner Heide forest.

Names deliberately left unclassified after the December 2026 flora/fauna review: Altstadt names that likely derive from house signs or inns (`Liliengasse`, `Rosmaringasse`, `Feigengasse`, `Palmstraße`, `Löwenstraße`, `Weintraubenstraße`, `Hechtstraße`), land-use names (`Alte Kirschplantage`, `Rosenschulweg`, `Grasweg`), field names (`Tännicht…`, `Dörnichtweg`, `Eichigtweg`), the Dresdner Heide junction `Gänsefuß`, and idioms or mythical names (`Katzensprung`, `Drachenschlucht`, `Nixenweg`, `Gnomenstieg`).
