# Usage:
#   jq -R -r -f scripts/street-directory-index.jq data/strassenverzeichnis.csv
#
# Emits one TSV row per Straßenschlüssel:
#   Straßenschlüssel<TAB>Straßenname<TAB>Anzahl Segmente
#
# The first three fields are safe to split on semicolons: the street key is
# unquoted and the street-name field precedes the remaining administrative data.

def trim: gsub("^\\s+|\\s+$"; "");

def street:
  split(";") as $fields
  | {
      key: ($fields[1] | trim),
      name: ($fields[2] | gsub("^\"|\"$"; "") | trim),
    };

[., inputs | street | select(.key | test("^[0-9]+$"))]
| sort_by(.key)
| group_by(.key)
| map({ key: .[0].key, name: .[0].name, segments: length })
| sort_by(-.segments, .name, .key)
| .[]
| [.key, .name, (.segments | tostring)]
| @tsv
