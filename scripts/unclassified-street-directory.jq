# Usage:
#   jq -R -r --slurpfile streets data/streets.json \
#     --rawfile persons src/lib/person-data.ts \
#     -f scripts/unclassified-street-directory.jq data/strassenverzeichnis.csv
#
# Emits one TSV row per street with no associated person in the WFS or local annotations:
#   Straßenschlüssel<TAB>Straßenname<TAB>Anzahl Segmente
#
# These streets are outside the existing gender, era, and category taxonomies.
# The street key is shared by the WFS data and the street directory.

def trim: gsub("^\\s+|\\s+$"; "");

def street:
  split(";") as $fields
  | {
      key: ($fields[1] | trim),
      name: ($fields[2] | gsub("^\"|\"$"; "") | trim),
    };

($streets[0].features
 | map(
     select((.properties.person // "") | gsub("\\s"; "") != "")
     | { (.properties.str_ident): true }
   )
 + [$persons | scan("(?m)^  \\\"([0-9]{5})\\\":") | { (.[0]): true }]
 | add
 | if . == null then {} else . end) as $personStreetKeys
| [., inputs | street | select(.key | test("^[0-9]+$"))]
| sort_by(.key)
| group_by(.key)
| map({ key: .[0].key, name: .[0].name, segments: length })
| map(select($personStreetKeys[.key] | not))
| sort_by(-.segments, .name, .key)
| .[]
| [.key, .name, (.segments | tostring)]
| @tsv
