# Protected village-centre boundaries

`village-boundaries.json` is a curated GeoJSON overlay of **35 protected areas
covering 36 of the 50 village annotations** in `src/lib/village-data.ts`.
It is not a Gemarkungen dataset, a complete inventory of historical villages,
or an export of every conservation area in Dresden. An unmatched village does
not imply that it has no historical centre or other protection.

## Official source and license

- Dataset: **Erhaltungssatzungen**, Landeshauptstadt Dresden,
  Amt für Stadtplanung und Mobilität; OGC API collection `L356`, metadata node `492`.
- [Source GeoJSON](https://kommisdd.dresden.de/net4/public/ogcapi/collections/L356/items?limit=1000)
- [Official layer metadata](https://kommisdd.dresden.de/net3/public/ogc.ashx?Service=Ikx&RenderHint=TargetHtml&NODEID=492&)
- [Themenstadtplan](https://stadtplan.dresden.de?TH=SPA_ERHALTGSATZ)
- [Datenlizenz Deutschland – Namensnennung – Version 2.0](https://www.govdata.de/dl-de/by-2-0)
  (`dl-de/by-2-0`, confirmed by the official layer metadata).

Attribution (plain text, also exported as `VILLAGE_BOUNDARY_ATTRIBUTION`):

> Landeshauptstadt Dresden, Amt für Stadtplanung und Mobilität – Erhaltungssatzungen; Datenlizenz Deutschland – Namensnennung – Version 2.0; bearbeitete Auswahl historischer Dorfkerne

Reuse should retain the attribution, source link, license link, and indication
of modifications. The snapshot's top-level `source` foreign member records these
alongside the number of input features. The initial fetch contained **74**
Polygon/MultiPolygon features; it also included unrelated districts, housing
estates and two areas whose procedures were not yet in force. Selected features
must have `plan_stand: "In Kraft getreten"`.

The source describes the legal conservation areas under § 172 BauGB. Its metadata
warns that boundaries were drawn against the cadastral map current at enactment
and may not align perfectly with today's cadastral boundaries. These are not
newly reconstructed historical village extents or legally authoritative surveys.

## Selection and intentional gaps

`src/lib/village-boundaries.ts` contains the explicit, reviewed ordinance-ID to
village mapping and expected original `name2` values. Runtime selection does not
use substring searches, street positions, or district-name heuristics.
`verf_nr` identifies an ordinance; selected `schluessel` values must match it.
Name, identifier or legal-status changes fail refresh for manual review.

Street details use this same reviewed mapping to show the original area name and
ordinance ID. Each source link selects that exact ordinance's official GeoJSON
record using the documented cardo API `filter=verf_nr=="H-01-07"` expression
(URL-encoded), rather than linking every village to the same layer metadata.
A plain `verf_nr=...` query is **not** a filter on this server: it returns all
areas. Ordinance-ID filters avoid depending on the service's numeric feature IDs.
The GeoJSON format is identified next to each source link.

The Themenstadtplan link retains `TH=SPA_ERHALTGSATZ` and adds the documented
`STRASSE` parameter for the selected street. This locates the street with the
conservation layer enabled; it does not claim to select the ordinance polygon.
The general layer metadata remains linked in the legend; the license link is
retained in street details. These outline-source links appear only for matched
villages, not for all village annotations. All village-centre streets omit the
no-person message.

Link syntax: [cardo API documentation](https://www.cardogis.com/WFS3Server#items)
and [Themenstadtplan help](https://stadtplan.dresden.de/content.aspx?method=Help%2CApplicationContent).

- `H-01-07`, **Dorfkern Gorbitz**, is included.
- There is no matching **Gruna** or **Gompitz** polygon in this source.
- `H-01-18`, **Dorfkern Leubnitz-Neuostra**, explicitly maps to the existing
  **Leubnitz** annotation. The original area name is retained, not relabeled as
  a separate Leubnitz-only boundary.
- `H-01-28`, **Dorfkern Omsewitz/Burgstädtel**, remains a **single feature** with
  `villages: ["Omsewitz", "Burgstädtel"]`; it is neither split nor duplicated.
- `H-01-34` retains the source spelling **Dorfkerne Roßthal**.
- `H-01-14`, **Dorfkern Kleinpestiz**, maps to the existing **Pestitz**
  annotation for **Altpestitz**. The [original ordinance of 4 June 1992](https://www.dresden.de/media/pdf/satzungen/satzung_erhalt_hist_dorfkerne.pdf),
  §1, entry 14, names **Dorfkern Kleinpestitz** and explicitly describes the
  boundary at **Altpestitz 1**. The original GIS spelling is retained.
- `H-01-19`, **Dorfkern Leutwitz**, maps to **Leutewitz**. The same ordinance,
  §1, entry 19, names **Dorfkern Leutewitz**, with **Altleutewitz**, Omsewitzer
  Grund and Warthaer Straße on its northern boundary and Ockerwitzer Straße
  on its southern boundary. The original GIS spelling is retained.
  These two aliases were verified against the ordinance text, not inferred
  solely from similar names or automatically corrected.
- Areas such as Königswald (`H-08`), Altleuteritz in Dresden-Mobschatz (`H-11`),
  Wohnanlage Altpieschen (`H-32`), Wohnanlage Zeunerstraße in Dresden-Räcknitz
  (`H-38`) and Striesen Nordost (`H-46 A`) are not substitutes for village cores.

The **14 unmatched annotations** are Friedersdorf, Gomlitz, Gompitz, Gruna,
Kleinzschachwitz, Mobschatz, Naußlitz, Nickern, Räcknitz, Striesen, Torna,
Weixdorf, Wölfnitz and Übigau.

## Snapshot format and refresh

Each feature has a Polygon or MultiPolygon geometry and these properties:

- `ordinanceId`: original `verf_nr`, e.g. `H-01-07`.
- `name`: unmodified `name2`, e.g. `Dorfkern Gorbitz`.
- `villages`: explicit names matching the local village annotations.

Coordinates, polygon parts and holes are preserved without rounding, reprojection
or simplification. Legacy `crs`, feature IDs, unrelated source properties and
export timestamps are omitted. Features are sorted lexically by ordinance ID;
JSON uses two-space indentation and a trailing newline. There is no volatile
fetch date; Git records snapshot revisions.

From the repository root, with Node >=22.18:

```sh
node --experimental-strip-types scripts/refresh-village-boundaries.ts
pnpm exec vitest run tests/village-boundaries.test.ts
```

The package-level `pnpm refresh:village-boundaries` alias can invoke the same
updater. On Node versions supporting it, `--use-env-proxy` may be needed in
proxy-only environments. Refresh requires HTTPS access to `kommisdd.dresden.de`;
tests use only the checked-in snapshot and synthetic source fixtures.

The updater fetches and fully prepares data **before writing**. HTTP/JSON errors,
missing or duplicate curated IDs, changed selected properties, invalid feature
properties, invalid Polygon/MultiPolygon coordinates, inconsistent
`numberReturned`/`numberMatched`, malformed links and advertised `next` pages
abort refresh rather than replacing the snapshot with incomplete output. The
current endpoint returns `numberReturned` and no `numberMatched`; missing curated
IDs provide an additional completeness check. If pagination is introduced,
increase the limit or implement a reviewed full-page fetch before refreshing.
Unrelated malformed features also fail validation instead of being hidden by
selection. This validates coordinate structure, finite WGS84 ranges and closed
rings, not full polygon topology such as self-intersections.
