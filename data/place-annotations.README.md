# Curated place references

`src/lib/place-data.ts` is the source of truth for place annotations. Entries use stable WFS street IDs, not automatic suffix matching. German places are grouped by Bundesland; Dresden localities and historical local sites use `Dresden`. Base annotations use `street-name-inference` / `medium` confidence. Reviewed evidence in `src/lib/place-evidence/` can promote an annotation to `source-backed` / `high`; historical and secondary sources are not official WFS annotations or municipal naming resolutions.

## First incremental review, December 2026

Added 38 street IDs: 25 references to places in Sachsen or Thüringen and 13 references within Dresden. `tests/place-data.test.ts` checks every added ID against the exact street name in `data/streets.json`, its expected place/group, inclusion in the German-place view, and exclusion from the unclassified view. This is an incremental review, not a claim that every remaining place reference has been found.

The additions include Waldheimer, Mohorner, Döhlener, Leubnitzer and Strehlener streets, plus Reisewitzer Straße. Historical villages retain their names even when they are now part of a larger municipality (for example Mohorn in Wilsdruff and Döhlen in Freital).

### Naming distinctions

| Street ID | Street | Treatment |
| --- | --- | --- |
| `03004` | Eisenberger Straße | Eisenberg bei Moritzburg, **Sachsen**, not the town in Thüringen. |
| `10069` | Dobritzer Straße | The former Großdobritz in **Dresden**, not Großdobritz near Niederau. |
| `12009` | Klingenberger Straße | Klingenberg in **Sachsen**, not a namesake elsewhere. |
| `13016` | Reisewitzer Straße | **Vorwerk Reisewitz**, a historical Dresden site, not a separate town. The Vorwerk itself took its name from Johann Wratislaw von Reisewitz. |
| `13012` | Frankenbergstraße | **Not added as a town**: named after the local field parcel „Frankenberg“. Remains unclassified by the current taxonomies. |
| `13004`, `13019` | Bünauplatz, Bünaustraße | **Not added as places**: the street snapshot already names Heinrich Graf von Bünau as their namesake. |

### Review sources

- [Stadtwiki: Systematik der Straßennamen](https://www.stadtwikidd.de/wiki/Systematik_der_Stra%C3%9Fennamen): regional naming clusters (Sachsen, Erzgebirge, Oberlausitz), Gotha/Ilmenau, Wölfnitzer Ring and Pestitzer Weg. Its grouping of Eisenberger Straße under Thüringen conflicts with Hantzsch's specific entry; the latter is used here.
- Adolf Hantzsch, *Namenbuch der Straßen und Plätze Dresdens* (1905), via Wikisource:
  - [p. 46](https://de.wikisource.org/wiki/Seite:Heft17-18VereinGeschichteDresden1905.pdf/46): Döhlener and Dobritzer streets.
  - [p. 49](https://de.wikisource.org/wiki/Seite:Heft17-18VereinGeschichteDresden1905.pdf/49): Eisenberger Straße.
  - [p. 55](https://de.wikisource.org/wiki/Seite:Heft17-18VereinGeschichteDresden1905.pdf/55): Frankenbergstraße's field-name origin.
  - [p. 90](https://de.wikisource.org/wiki/Seite:Heft17-18VereinGeschichteDresden1905.pdf/90): Klingenberger Straße.
  - [p. 92](https://de.wikisource.org/wiki/Seite:Heft17-18VereinGeschichteDresden1905.pdf/92): Kötzschenbroder Straße.
  - [p. 102](https://de.wikisource.org/wiki/Seite:Heft17-18VereinGeschichteDresden1905.pdf/102): Lommatzscher Straße.
  - [p. 110](https://de.wikisource.org/wiki/Seite:Heft17-18VereinGeschichteDresden1905.pdf/110): Mockritzer Straße.
- Individual street histories: [Wehlener Straße](https://www.stadtwikidd.de/wiki/Wehlener_Stra%C3%9Fe), [Cämmerswalder Straße](https://www.stadtwikidd.de/wiki/C%C3%A4mmerswalder_Stra%C3%9Fe), [Gothaer Straße](https://www.stadtwikidd.de/wiki/Gothaer_Stra%C3%9Fe), [Ilmenauer Straße](https://de.wikipedia.org/wiki/Ilmenauer_Stra%C3%9Fe_(Dresden)), [Seifhennersdorfer Straße](https://www.neustadt-ticker.de/232546/alltag/vorgestellt/strassenplaetze/kinderparadies-seifhennersdorfer-strasse).
- Dresden references: [Leubnitzer Straße](https://www.dresdens-stadtteile.de/docs/zentrum/sudvorstadt/strassen_sudvorstadt/leubnitzer_strasse/), [Strehlener Straße](https://www.stadtwikidd.de/wiki/Strehlener_Stra%C3%9Fe), [Löbtauer Straße](https://www.stadtwikidd.de/wiki/L%C3%B6btauer_Stra%C3%9Fe), [Meußlitzer Straße](https://www.stadtwikidd.de/wiki/Meu%C3%9Flitzer_Stra%C3%9Fe), [Oberpoyritz street origins](https://de.wikipedia.org/wiki/Liste_der_Stra%C3%9Fen_und_Pl%C3%A4tze_in_Oberpoyritz).
- [Reisewitzer Straße](https://www.stadtwikidd.de/wiki/Reisewitzer_Stra%C3%9Fe) and [Bünaustraße](https://www.stadtwikidd.de/wiki/B%C3%BCnaustra%C3%9Fe): distinguish local-site and person references from towns.

## Full unclassified-list review, December 2026

Reviewed all **1,402** remaining named-street candidates alphabetically, not just names matched by a place-name suffix. Compared these with the application's **1,768** unique unclassified IDs as well: the additional 366 entries absent from the street-directory CSV are principally numbered paths, motorway/interchange labels, rail/tram infrastructure and a few non-place street names. Incidental locality labels in those infrastructure names are not treated as namesakes.

Added **443** street-ID annotations:

- **273** German town/village references, grouped by Bundesland.
- **141** Dresden locality or historical settlement/site references.
- **29** foreign town references, grouped by current country.

This leaves **959** street-directory candidates, or **1,325** unique IDs in the application's unclassified view for the current snapshot. Neither count means all remaining streets have unknown origins: some refer to features outside the current taxonomies, and some place-like names remain unresolved.

The complete regression list, including exact street names, expected places/groups and which cases have reviewed evidence, is in [`tests/fixtures/place-review-cases.ts`](../tests/fixtures/place-review-cases.ts). These independent expectations are checked against the actual street snapshot and the German/foreign/unclassified filters. The original `data/place-reference-review.tsv` is optional, ignored local review notes; neither tests nor the application require it. `src/lib/place-data.ts` remains the application's annotation source of truth.

Examples:

| Streets | Place | Group |
| --- | --- | --- |
| Brixener Straße | Brixen | Italien |
| Brabschützer Straße; Brabschützer Straße (CB) | Brabschütz | Dresden |
| Bregenzer Weg | Bregenz | Österreich |
| Meraner Straße; Trienter Straße | Meran; Trient | Italien |
| Brünner Straße; Iglauer Straße; Troppauer Straße | Brünn; Iglau; Troppau | Tschechien |
| Hermannstädter Straße; Klausenburger Straße; Kronstädter Platz | Hermannstadt; Klausenburg; Kronstadt | Rumänien |
| Königsberger Straße | Königsberg / Kaliningrad | Russland |
| Wurgwitzer Straße; Zauckeroder Straße | Wurgwitz; Zauckerode | Sachsen |

### Evidence and remaining ambiguities

The initial `street-name-inference` / `medium` classification distinguished name-derived annotations from official records. A regional naming pattern plus an identifiable place supports a curated inference, not a claim to have inspected an official naming resolution. The subsequent evidence review below now distinguishes directly supported namesakes from those inferences. For example, [Brixener Straße](https://www.stadtwikidd.de/wiki/Brixener_Stra%C3%9Fe) has a specific secondary naming-history source identifying Italy; [Bregenzer Weg](https://www.stadtwikidd.de/wiki/Bregenzer_Weg) has no documented naming date or original resolution. The structured evidence notes distinguish those cases. Where the exact municipality of a Saxon namesake was not established, the annotation avoids an unsupported municipality qualifier.

These place-like names were deliberately **not** added as towns:

| Street | Reason |
| --- | --- |
| Bischofswerder Straße | [Stadtwiki/Kregelin](https://www.stadtwikidd.de/wiki/Bischofswerder_Stra%C3%9Fe) identifies Bischofswerda; [Neustadt-Geflüster](https://www.neustadt-ticker.de/35091/alltag/vorgestellt/strassenplaetze/die-bischofswerder-strasse) disputes that and suggests a local Werder. Conflict unresolved. |
| Feldkirchner Weg | [Origin unknown](https://www.stadtwikidd.de/wiki/Feldkirchner_Weg); Feldkirchen district and Feldkirch town are competing suggestions. |
| Granitzer Weg | Granitz may refer to the landscape or hunting lodge; no established Lancken-Granitz settlement reference. |
| Gohrischstraße | [Street article](https://www.stadtwikidd.de/wiki/Gohrischstra%C3%9Fe) and [local history](https://www.dresdner-stadtteile.info/Ost/Seidnitz/Strassen_Seidnitz/strassen_seidnitz.html) disagree between the village and the rock. |
| Lößnitzweg | Only a probable identification of the exact namesake; retained for further review. Lößnitzstraße is a separate, documented reference to Ober-/Niederlößnitz and was added. |
| Oberndorfer Weg | [Naming origin unknown](https://www.stadtwikidd.de/wiki/Oberndorfer_Weg); the Austrian naming cluster alone does not identify which Oberndorf. |
| Seefelder Weg | [Seefeld in Tirol only conjectured](https://www.stadtwikidd.de/wiki/Seefelder_Weg); same-named places also exist in Germany. |
| Ullersdorf-Langebrücker Straße | References both Sachsen and Dresden; one place-group field cannot faithfully express both. |
| Rehefelder Straße | Names the hunting lodge Rehefeld, not simply the settlement. |
| Frankenbergstraße | Field parcel, not the town. |
| Schweizer Straße | Restaurant reference, not Switzerland. |
| Wartburgstraße; Königsteinstraße | Castle/fortress references, not towns. |

Mountains, rocks, valleys, islands and broad country/region names (for example Südtiroler Straße, Steirische Straße, Spreewalder Straße and Österreicher Straße) were outside this settlement-focused pass. No new taxonomy or blanket automatic name rule was introduced.

## Linked evidence and confidence review, December 2026

The first evidence pass reviewed all **202** additions with recorded source URLs. The remaining **241** additions have no recorded source link and remain inferred. The test fixture preserves this evidence inventory. That pass omitted earlier annotations outside the full-list review, even where the initial review above had already recorded explicit naming sources.

A follow-up reassessed all **38** initial additions: **30** have explicit naming evidence and **8** retain uncertainty. The combined evidence tables now contain **240** entries:

- **183** reviewed entries use `source-backed` / `high` in the data.
- **57** linked entries remain `street-name-inference` / `medium` in the data. Neither confidence labels nor any classification-method lines are displayed for any classification category; namesake details, source links and specific uncertainty notes remain visible.
- Both groups show evidence and explanations directly, without a collapsed section. Links use short source names such as **Stadtwiki**, **Wikipedia** or **Wikisource**; full citation titles remain in tooltips. Inference entries use **Quellen und Unsicherheit**, not **Belege zur Zuordnung**.

`src/lib/place-evidence.ts` combines the alphabetically split evidence tables under `src/lib/place-evidence/`. Each entry has an explicit `assessment` (`documented` or `inference`) and structured `sources` containing a title, HTTPS URL and explanatory note. `place-data.ts` derives classification method/confidence from that assessment. A URL alone never upgrades an entry. The TypeScript test fixture preserves the earlier classification-review expectations; the evidence tables record this newer source assessment.

### Review rules

1. Use `documented` only when the inspected source explicitly supports the street's current namesake and place group, with no unresolved contradiction about that identification.
2. Historical dictionaries, street histories and directly relevant secondary accounts can establish a namesake. Label them `source-backed`, **not** `official-record`; citing a municipal resolution indirectly is not the same as inspecting that resolution.
3. A general page showing that a town exists, a Commons label, a naming cluster or a source's own “probably” is not sufficient. Keep `inference` and explain the limitation.
4. Where a source is unavailable or returns no readable content, retain the link but state that the namesake could not be checked in this review. Do not treat failed retrieval as evidence against the existing classification.
5. Separate disagreement about a naming date from disagreement about the namesake. For example, Köttewitzer Straße's source gives inconsistent years but identifies Köttewitz consistently; the date caveat remains visible.

Examples: Brixener Straße's individual history explicitly identifies Brixen in Italy and cites Kregelin, so it is source-backed. Bregenzer Weg's article calls Bregenz merely a likely namesake and says its origin is unknown, so it remains inferred. Hennersdorfer Weg is supported specifically as Hennersdorf at Augustusburg; Hirschfelder Straße's Commons category is not treated as a historical naming record. Neudecker Straße and Langenauer Weg keep their source-comparison caveats and medium confidence.

Recovered evidence includes Döhlener Straße (Hantzsch's explicit direction toward Döhlen, now Freital), Dobritzer Straße (the former Großdobritz in Dresden), Eisenberger Straße (Eisenberg bei Moritzburg in Sachsen), Mohorner Straße, Waldheimer Straße, Leubnitzer Straße and Strehlener Straße. Reisewitzer Straße retains the historical Vorwerk Reisewitz as its namesake rather than being recast as a town or direct person reference.

The eight initial additions not promoted are Leubnitzer Höhe, Löbtauer Straße, Moritzburger Straße, Moritzburger Platz, Nickerner Straße, Strehlener Platz, Weesensteiner Straße and Zinnwalder Straße. Their evidence notes distinguish missing explicit naming explanations, unreadable content and actual contradictions: Moritzburger Straße's sources differ between the town and hunting lodge, while Weesensteiner Straße's history explicitly names the castle rather than the settlement. Those existing place annotations remain uncertain; links do not establish their current settlement classification.

Tests in `tests/place-evidence.test.ts` cover all 202 linked review cases plus the 38 initial additions, unique IDs, evidence propagation, HTTPS links, explicit upgrade/retain cases, and server-rendered source links/uncertainty notes in the info panel. Coverage requires the reviewed cases to be included without restricting evidence to that one fixture. Both test suites use the checked-in TypeScript fixture, not local TSV files. Every documented entry is also rendered to check that it never displays inferred or medium-confidence wording. No external requests are made by the application to obtain evidence; links are opened only when selected by the user. Tests are offline and do not assert that external pages remain available.

After changing annotations, run `sh scripts/refresh-classification-candidates.sh` to update the thematic candidate lists. They are review aids, not classifications.
