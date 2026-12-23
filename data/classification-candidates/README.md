# Classification candidates

These TSV files pre-sort streets from the remaining unclassified candidate list into likely thematic groups. They are **not classifications**: a name can match a pattern for unrelated reasons, especially place names that contain an animal, plant, or landscape term.

Each file has three tab-separated columns:

```text
Straßenschlüssel	Straßenname	Anzahl Segmente
```

The source list excludes streets already classified as people, German places, European places, Dresden localities, animals, plants, or old village centres, and excludes descriptive prepositional street names. It is generated with `scripts/unclassified-place-street-directory.jq`.

Review every row before adding it to an annotation table. In particular, do not infer an animal category from town names such as `Bärensteiner Straße` or `Hirschfelder Straße`.
