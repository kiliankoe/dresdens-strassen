# Abgleich mit der Stadtwiki-Straßenliste

Quelle für die Linkziele: [Liste Dresdner Straßen](https://www.stadtwikidd.de/wiki/Liste_Dresdner_Stra%C3%9Fen), Stadtwiki Dresden und seine Mitwirkenden ([geprüfte Revision 167293](https://www.stadtwikidd.de/sw/index.php?title=Liste_Dresdner_Stra%C3%9Fen&oldid=167293), [CC BY-NC-SA 2.0 DE](https://creativecommons.org/licenses/by-nc-sa/2.0/de/)). Die Liste nennt Mai 2025 als Datenstand. Der Abgleich übernimmt Linkziele, keine Artikeltexte oder Geometrien. Die amtliche Schreibweise, Straßen-ID und Geometrie bleiben unverändert; ein Link belegt keine Namensherkunft.

`pnpm refresh:stadtwiki` liest die aktuelle Liste einschließlich der noch nicht einsortierten Einträge. Es gleicht sie zuerst nach Namen (mit toleriertem Leerzeichen nach Ordnungszahlen), dann mit den Ortschaften und Gemarkungen aus `strassenverzeichnis.csv` ab. Es verwendet das tatsächliche Linkziel der Liste: `Dorfstraße (CB)` verweist etwa auf `Dorfstraße (Gohlis)`, nicht auf den gleichnamigen Eintrag in Niedersedlitz. Für nicht gelistete unklassifizierte Straßen prüft die MediaWiki-API Titel und Weiterleitungen. `Hornweg (SW)` und `Augustusweg (Trachau)` sind geprüfte Fälle, in denen ein Artikel mehrere amtliche Abschnitte abdeckt. Mehrdeutige Treffer werden nicht übernommen; rote Links und negative API-Abfragen ergeben `null`. **Verkehrswege** werden mit abgeglichen, aber wie bisher nicht in der App verlinkt.

## Ergebnis für Revision 167293

Von **3.205** Listeneinträgen lassen sich **3.197** eindeutig mit Karteneinträgen abgleichen. Gegenüber dem vorherigen Stand haben **2.553** weitere Straßen ein direktes Artikelziel; **46** vorhandene Linkziele wurden angepasst, unter anderem auf ortsteilgenaue Titel. `stadtwiki-streets.json` enthält insgesamt **3.178** Artikelziele und **8** geprüfte Fälle ohne Treffer. Ein fehlender Eintrag bedeutet nicht, dass es keinen passenden Artikel gibt.

| Listeneinträge ohne Kartentreffer | Abgleich |
| --- | --- |
| Am Ilschengraben, Am Erlichberg | Laut [Stadtwiki](https://www.stadtwikidd.de/wiki/Robert-Bosch-Ring) gingen beide 2021 im Robert-Bosch-Ring auf; die Kartendaten führen `05260` als Robert-Bosch-Ring. |
| Am Kammerholz (`05258`) | 2025 amtlich gelöscht ([Dresdner Amtsblatt e20-07-2025](https://www.dresden.de/media/pdf/amtsblatt/2025/elektronische-ausgabe/07/e20-07-2025.pdf)). |
| Edmund-Moeller-Weg (`10292`), Eva-Schulze-Knabe-Straße (`10291`) | Noch in der lokalen CSV, aber nicht im Kartenexport. Die Stadt hat die Flächen [eingezogen](https://www.dresden.de/media/pdf/amtsblatt/2024/elektronische-ausgabe/12/e43-12-2024.pdf) und den [Rückbau angekündigt](https://www.dresden.de/de/rathaus/aktuelles/pressemitteilungen/02/pm_047.php). |
| Friedrich-Bouché-Weg (`10309`), Georg-Starcke-Weg (`10310`) | Wege im [Großen Garten](https://www.stadtwikidd.de/wiki/Kategorie:Gro%C3%9Fer_Garten); in der lokalen CSV, aber nicht im Kartenexport. |
| Semmelweg (`04074`) | In der lokalen CSV in Hellerberge, aber nicht im Kartenexport. Der [Artikel](https://www.stadtwikidd.de/wiki/Semmelweg) nennt außerdem einen gleichnamigen Weg in der Dresdner Heide. |
