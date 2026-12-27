# Street classification jq recipes

The street directory contains multiple rows for one street because house-number ranges and administrative areas are stored separately. The jq scripts in `scripts/` collapse those rows by the shared `Straßenschlüssel` / WFS `str_ident` key and emit compact TSV:

```text
Straßenschlüssel<TAB>Straßenname<TAB>Anzahl Segmente
```

Use `rg` on the output instead of loading a complete list into an editor or chat context.

## Refresh all candidate files

Regenerate every file in `data/classification-candidates/` after changing
`src/lib/place-data.ts`, `src/lib/animal-data.ts`, `src/lib/plant-data.ts`, or
`src/lib/village-data.ts`:

```sh
./scripts/refresh-classification-candidates.sh
```

The script safely writes an empty file when a pre-sort has no remaining matches.

## 1. All streets in the directory

One row per directory street, sorted by segment count descending:

```sh
jq -R -r \
  -f scripts/street-directory-index.jq \
  data/strassenverzeichnis.csv
```

Count them:

```sh
jq -R -r \
  -f scripts/street-directory-index.jq \
  data/strassenverzeichnis.csv \
  | wc -l
```

## 2. Streets outside the person taxonomies

This excludes streets with a `person` in the WFS data or an annotation in `src/lib/person-data.ts`. These are outside the gender, era, and person-category taxonomies, but may already have a place annotation:

```sh
jq -R -r \
  --slurpfile streets data/streets.json \
  --rawfile persons src/lib/person-data.ts \
  -f scripts/unclassified-street-directory.jq \
  data/strassenverzeichnis.csv
```

## 3. All still-unclassified place candidates

This is the primary curation list. It excludes:

- person-named streets;
- street IDs already in `src/lib/place-data.ts`, `src/lib/animal-data.ts`, `src/lib/plant-data.ts`, or `src/lib/village-data.ts` (old village centres);
- descriptive location names starting with forms such as `Am`, `An der`, `Auf dem`, `Im`, `Zum`, or `Zur`.

```sh
jq -R -r \
  --slurpfile streets data/streets.json \
  --rawfile persons src/lib/person-data.ts \
  --rawfile annotations src/lib/place-data.ts \
  --rawfile animals src/lib/animal-data.ts \
  --rawfile plants src/lib/plant-data.ts \
  --rawfile villages src/lib/village-data.ts \
  --rawfile themes src/lib/theme-data.ts \
  -f scripts/unclassified-place-street-directory.jq \
  data/strassenverzeichnis.csv
```

Count the remaining candidates:

```sh
jq -R -r \
  --slurpfile streets data/streets.json \
  --rawfile persons src/lib/person-data.ts \
  --rawfile annotations src/lib/place-data.ts \
  --rawfile animals src/lib/animal-data.ts \
  --rawfile plants src/lib/plant-data.ts \
  --rawfile villages src/lib/village-data.ts \
  --rawfile themes src/lib/theme-data.ts \
  -f scripts/unclassified-place-street-directory.jq \
  data/strassenverzeichnis.csv \
  | wc -l
```

The list is already sorted by the number of address segments descending, so high-coverage streets appear first.

## 4. Search candidates by name

Search unresolved streets without materializing the complete result:

```sh
jq -R -r \
  --slurpfile streets data/streets.json \
  --rawfile persons src/lib/person-data.ts \
  --rawfile annotations src/lib/place-data.ts \
  --rawfile animals src/lib/animal-data.ts \
  --rawfile plants src/lib/plant-data.ts \
  --rawfile villages src/lib/village-data.ts \
  --rawfile themes src/lib/theme-data.ts \
  -f scripts/unclassified-place-street-directory.jq \
  data/strassenverzeichnis.csv \
  | rg -i 'Dohnaer|Kesselsdorfer|Budapester'
```

Search for likely German town-derived forms:

```sh
jq -R -r \
  --slurpfile streets data/streets.json \
  --rawfile persons src/lib/person-data.ts \
  --rawfile annotations src/lib/place-data.ts \
  --rawfile animals src/lib/animal-data.ts \
  --rawfile plants src/lib/plant-data.ts \
  --rawfile villages src/lib/village-data.ts \
  --rawfile themes src/lib/theme-data.ts \
  -f scripts/unclassified-place-street-directory.jq \
  data/strassenverzeichnis.csv \
  | rg -i '\t.*(er|sche|ische) (Straße|Platz|Weg|Allee|Ring|Landstraße|Brücke)\t'
```

This last command is only a **candidate heuristic**. It finds many town-like street names, but it can also match non-town names and cannot establish the intended namesake.

## 5. Search a Bundesland or region in a bounded pass

Pass a small, reviewed set of likely place forms to `rg`. For example, a Saxon search:

```sh
jq -R -r \
  --slurpfile streets data/streets.json \
  --rawfile persons src/lib/person-data.ts \
  --rawfile annotations src/lib/place-data.ts \
  --rawfile animals src/lib/animal-data.ts \
  --rawfile plants src/lib/plant-data.ts \
  --rawfile villages src/lib/village-data.ts \
  --rawfile themes src/lib/theme-data.ts \
  -f scripts/unclassified-place-street-directory.jq \
  data/strassenverzeichnis.csv \
  | rg -i 'Dohnaer|Kesselsdorfer|Radeburger|Tharandter|Schandauer|Altenberger|Marienberger|Eibenstocker|Kipsdorfer|Liebstädter|Saalhausener|Wehlener'
```

Expand the alternation only with towns that can be assigned confidently to a current Bundesland.

## 6. Review Dresden-locality names

Use the person-only list—not the fully unresolved list—when reviewing Dresden names, because confirmed Dresden localities are already annotated and therefore absent from the final candidate list:

```sh
jq -R -r \
  --slurpfile streets data/streets.json \
  --rawfile persons src/lib/person-data.ts \
  -f scripts/unclassified-street-directory.jq \
  data/strassenverzeichnis.csv \
  | rg -i 'Übigauer|Pillnitzer|Prohliser|Striesener|Klotzscher|Blasewitzer|Gorbitzer|Weixdorfer|Zschertnitzer'
```

## Classification rules

Before adding an entry to `src/lib/place-data.ts`:

1. Confirm that the exact five-digit ID appears in the current candidate output.
2. Add only an obvious town/city or Dresden-locality reference.
3. Use the current Bundesland for German places, or the country for non-German places.
4. Skip ambiguous names, generic streets, people, landscapes, rivers, and multi-place references.
5. Current annotations default to `street-name-inference` with `medium` confidence. Upgrade to `official-record` / `high` only when an authoritative naming source has been recorded.
