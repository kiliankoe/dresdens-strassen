# Usage:
#   jq -R -r \
#     --slurpfile streets data/streets.json \
#     --rawfile annotations src/lib/place-data.ts \
#     --rawfile animals src/lib/animal-data.ts \
#     --rawfile plants src/lib/plant-data.ts \
#     --rawfile villages src/lib/village-data.ts \
#     --rawfile themes src/lib/theme-data.ts \
#     -f scripts/unclassified-place-street-directory.jq \
#     data/strassenverzeichnis.csv
#
# Emits one TSV row per street that has neither an associated person nor a
# place, animal, plant, old village centre, or theme annotation:
#   Straßenschlüssel<TAB>Straßenname<TAB>Anzahl Segmente
#
# `place-data.ts`, `animal-data.ts`, `plant-data.ts`, `village-data.ts`, and
# `theme-data.ts` are the sources of truth for annotations. Their object keys must remain
# five-digit WFS street identifiers on their own lines in the respective `*_REFERENCES` objects.
#
# Descriptive location names beginning with a German preposition are omitted:
# Am, An der/dem/den, Auf der/dem/den, Bei, Im, In der/dem/den, Zum, Zur,
# Hinter, Vor, Über, Unter, Zwischen, Gegenüber, Entlang, and Durch.

def trim: gsub("^\\s+|\\s+$"; "");

def street:
  split(";") as $fields
  | {
      key: ($fields[1] | trim),
      name: ($fields[2] | gsub("^\"|\"$"; "") | trim),
    };

def key_set:
  map({ (.): true })
  | add
  | if . == null then {} else . end;

def descriptive_location_name:
  test(
    "^(am|an (der|dem|den)|auf (der|dem|den)|bei(m| (der|dem|den))?|im|in (der|dem|den)|zum|zur|hinter( (der|dem|den))?|vor( (der|dem|den))?|über( (der|dem|den))?|unter( (der|dem|den))?|zwischen|gegenüber|entlang|durch)(\\s|$)";
    "i"
  );

($streets[0].features
 | map(
     select((.properties.person // "") | gsub("\\s"; "") != "")
     | .properties.str_ident
   )
 | key_set) as $personStreetKeys
| ($annotations
   | [scan("(?m)^  \\\"([0-9]{5})\\\":") | .[0]]
   | key_set) as $annotatedPlaceStreetKeys
| ($animals
   | [scan("(?m)^  \\\"([0-9]{5})\\\":") | .[0]]
   | key_set) as $annotatedAnimalStreetKeys
| ($plants
   | [scan("(?m)^  \\\"([0-9]{5})\\\":") | .[0]]
   | key_set) as $annotatedPlantStreetKeys
| ($villages
   | [scan("(?m)^  \\\"([0-9]{5})\\\":") | .[0]]
   | key_set) as $annotatedVillageStreetKeys
| ($themes
   | [scan("(?m)^  \\\"([0-9]{5})\\\":") | .[0]]
   | key_set) as $annotatedThemeStreetKeys
| ($annotatedPlaceStreetKeys + $annotatedAnimalStreetKeys + $annotatedPlantStreetKeys + $annotatedVillageStreetKeys + $annotatedThemeStreetKeys) as $classifiedStreetKeys
| [., inputs | street | select(.key | test("^[0-9]+$"))]
| sort_by(.key)
| group_by(.key)
| map({ key: .[0].key, name: .[0].name, segments: length })
| map(
    select(
      ($personStreetKeys[.key] | not)
      and ($classifiedStreetKeys[.key] | not)
      and (.name | descriptive_location_name | not)
    )
  )
| sort_by(-.segments, .name, .key)
| .[]
| [.key, .name, (.segments | tostring)]
| @tsv
