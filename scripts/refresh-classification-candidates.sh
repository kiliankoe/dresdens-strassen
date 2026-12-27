#!/usr/bin/env sh

set -eu

cd "$(dirname "$0")/.."

output_dir="data/classification-candidates"
candidates="$output_dir/.unclassified-candidates.tsv"
trap 'rm -f "$candidates"' EXIT

mkdir -p "$output_dir"

jq -R -r \
  --slurpfile streets data/streets.json \
  --rawfile persons src/lib/person-data.ts \
  --rawfile annotations src/lib/place-data.ts \
  --rawfile animals src/lib/animal-data.ts \
  --rawfile plants src/lib/plant-data.ts \
  --rawfile villages src/lib/village-data.ts \
  --rawfile themes src/lib/theme-data.ts \
  -f scripts/unclassified-place-street-directory.jq \
  data/strassenverzeichnis.csv > "$candidates"

write_matches() {
  pattern="$1"
  output="$2"

  rg -i "$pattern" "$candidates" > "$output" || {
    status=$?
    [ "$status" -eq 1 ] || exit "$status"
  }
}

write_matches \
  'Adler|Amsel|Bär|Biber|Dachs|Drossel|Eichhörnchen|Elster|Eule|Falke|Fink|Fuchs|Gimpel|Girlitz|Goldammer|Habicht|Hase|Hecht|Hirsch|Hund|Igel|Kleiber|Kranich|Kuckuck|Lerche|Löwe|Meise|Möwe|Nachtigall|Reh|Rabe|Rotkehlchen|Schwalbe|Specht|Sperling|Stieglitz|Storch|Taube|Wachtel|Wolf|Zaunkönig|Zeisig|Ziege' \
  "$output_dir/animals.tsv"

write_matches \
  'Ahorn|Akazie|Amaryll|Anemone|Aster|Azalee|Binse|Birke|Buche|Buchsbaum|Chrysanthem|Dahlie|Dorn|Eiche|Erika|Erle|Esche|Espe|Farn|Feige|Fichte|Flieder|Föhre|Forsythie|Georgine|Geranie|Ginster|Gras|Hagebutte|Holunder|Hopfen|Iris|Jasmin|Kalmus|Kamelie|Kamille|Kastanie|Kiefer|Kirsch|Koriander|Kornblume|Kresse|Lärche|Liebstöckel|Liguster|Lilie|Linde|Marg[ae]rite|Maulbeer|Melisse|Moos|Narzisse|Nelke|Nessel|Nu(ss|ß)|Orchidee|Palm|Pappel|Platane|Robinie|Rose|Rosmarin|Schilf|Schlehe|Seidelbast|Sonnenblume|Tanne|Thymian|Tulpe|Ulme|Veilchen|Wacholder|Weide|Weintraube' \
  "$output_dir/plants.tsv"

write_matches \
  'Berg|Tal|Bach|Aue|Wald|Heide|Feld|Wiese|Ufer|Grund|Höhe|Leite|Hain|Moor|Quelle|Teich|See|Elb|Flur|Stein' \
  "$output_dir/landscape.tsv"

write_matches \
  'Bahnhof|Brücke|Kirche|Kapelle|Mühle|Markt|Schule|Garten|Hof|Tor|Mauer|Post|Gericht|Fabrik|Hammer|Hütte|Siedlung|Werk|Ziegelei|Brauerei' \
  "$output_dir/infrastructure.tsv"

write_matches \
  'Budapester|Wiener|Straßburger|Breslauer|Prager|Teplitzer|Tetschener|Bodenbacher|Laibacher|Salzburger|Coventry|St\.Petersburger|Belgrader|Bukarester|Kiewer|Moskauer|Warschauer|Krakauer|Pariser|Londoner|Amsterdamer|Brüsseler|Stockholmer|Osloer|Kopenhagener|Zürcher|Genfer|Mailänder' \
  "$output_dir/foreign-towns.tsv"
