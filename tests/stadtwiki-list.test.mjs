import assert from "node:assert/strict";
import { test } from "node:test";
import { matchStadtwikiStreetList, parseStadtwikiStreetList } from "../scripts/stadtwiki-list.mjs";

const list = parseStadtwikiStreetList(`
  <table><tr><td>Inhaltsverzeichnis</td></tr></table>
  <table width="100%" class="artikeltabelle"><tr><th>Straßen</th></tr><tr>
    <td><a href="/wiki/1._Steinweg">1. Steinweg</a></td>
    <td><a href="/wiki/Stra%C3%9Fe_des_17._Juni">Straße des 17. Juni</a></td>
    <td><a href="/wiki/Dorfstra%C3%9Fe_(Gohlis)">Dorfstraße (Cossebaude)</a></td>
    <td><a href="/wiki/Dorfstra%C3%9Fe_(Niedersedlitz)">Dorfstraße (Niedersedlitz)</a></td>
    <td><a href="/sw/index.php?title=Kraftwerk_Mitte_(Stra%C3%9Fe)&amp;action=edit&amp;redlink=1">Kraftwerk Mitte</a></td>
    <td></td>
  </tr></table>
  <ul><li>noch einsortieren: <a href="/wiki/Emanuel-Goldberg-Platz">Emanuel-Goldberg-Platz</a></li></ul>
`);

const street = (strIdent, name) => ({ strIdent, name });

test("extracts street links, including the unsorted entry and redlinks", () => {
  assert.equal(list.size, 6);
  assert.equal(list.get("Dorfstraße (Cossebaude)").title, "Dorfstraße (Gohlis)");
  assert.equal(list.get("Emanuel-Goldberg-Platz").title, "Emanuel-Goldberg-Platz");
  assert.equal(list.get("Kraftwerk Mitte").title, null);
});

test("matches ordinal spacing and uses the municipal district for namesakes", () => {
  const { matches } = matchStadtwikiStreetList([
    street("01", "1.Steinweg"),
    street("02", "Straße des 17.Juni"),
    street("03", "Dorfstraße (CB)"),
    street("04", "Dorfstraße"),
    street("05", "Dorfstraße (Bühlau)"),
  ], list, new Map([["03", ["Cossebaude", "Gohlis"]], ["04", ["Niedersedlitz"]]]));
  assert.deepEqual([...matches.values()].map(({ title }) => title), [
    "1. Steinweg", "Straße des 17. Juni", "Dorfstraße (Gohlis)", "Dorfstraße (Niedersedlitz)",
  ]);
  assert.equal(matches.has("05"), false);
});

test("leaves multiple candidates and competing claims unresolved", () => {
  const { matches, ambiguous } = matchStadtwikiStreetList([
    street("01", "Dorfstraße"), street("02", "Dorfstraße (CB)"),
  ], list, new Map([["01", ["Cossebaude", "Niedersedlitz"]], ["02", ["Cossebaude"]]]));
  assert.equal(matches.size, 0);
  assert.equal(ambiguous.get("01").length, 2);
  assert.equal(ambiguous.get("02").length, 1);
});

test("does not assign a qualified entry already matched by its exact name", () => {
  const { matches } = matchStadtwikiStreetList([
    street("01", "Dorfstraße"), street("02", "Dorfstraße (Niedersedlitz)"),
  ], list, new Map([["01", ["Niedersedlitz"]]]));
  assert.equal(matches.has("01"), false);
  assert.equal(matches.get("02").title, "Dorfstraße (Niedersedlitz)");
});
