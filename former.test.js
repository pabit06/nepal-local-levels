// The former villages and municipalities. In a file of its own, so that it runs beside
// index.test.js and not after it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCAL_LEVELS, getLocalLevelByPcode, getLocalLevels, searchLocalLevels } from "nepal-local-levels";
import { FORMER_UNITS, searchFormerUnits, wardIn, whatWasHere, whereIsNow } from "nepal-local-levels/former";

const former = (district, name, kind) =>
  FORMER_UNITS.find((u) => u.district === district && u.name === name && (!kind || u.kind === kind));
const now = (district, name, ward, kind) => whereIsNow(former(district, name, kind), ward).map((l) => `${l.name} ${l.ward}`);

const units = FORMER_UNITS.filter((u) => !u.joined);
const joined = FORMER_UNITS.filter((u) => u.joined);

test("former: the 3,157 village committees and 217 municipalities the government counted", () => {
  assert.equal(units.filter((u) => u.kind === "village").length, 3157);
  assert.equal(units.filter((u) => u.kind === "municipality").length, 217);
  assert.equal(new Set(units.map((u) => `${u.district}/${u.name}`)).size, units.length);
  assert.equal(new Set(units.map((u) => u.district)).size, 75);
});

test("former: with the 758 that had joined a municipality, the 3,915 of the census of 2011", () => {
  assert.equal(joined.length, 758);
  assert.ok(joined.every((u) => u.kind === "village" && u.wards === 9));
  const villages = FORMER_UNITS.filter((u) => u.kind === "village");
  assert.equal(villages.length, 3915);
  assert.equal(new Set(villages.map((u) => `${u.district}/${u.name}`)).size, 3915);
});

test("former: a joined village is where its municipality is; its ward is known or null", () => {
  const divided = {}, unknown = {};
  for (const v of joined) {
    const places = new Set(former(v.district, v.joined, "municipality").parts.map((p) => p.pcode));
    assert.ok(v.parts.every((p) => places.has(p.pcode)), v.name);
    for (let w = 1; w <= 9; w++) {
      const found = v.parts.filter((p) => p.oldWards.includes(w));
      const sure = found.filter((p) => p.ward !== null);
      // Not known: each local level the municipality went to.
      assert.equal(found.length, sure.length || places.size, `${v.name} ${w}`);
      assert.ok(sure.length <= 2, `${v.name} ${w}`);
      if (sure.length === 2) (divided[v.name] ??= []).push(w);
      if (!sure.length) (unknown[v.name] ??= []).push(w);
    }
  }
  assert.deepEqual(unknown, { झलारी: [1, 8], पिपलाडी: [1, 2], "रौतेली बिचवा": [1, 2, 3, 4, 5, 6] });
  assert.deepEqual(divided, { "लक्ष्मीपुर बगेवा": [8, 9], "जीतपुर भवानीपुर": [7], बेलवा: [7] });
});

test("former: गोपालपुर and लक्ष्मीपुर बगेवा, whose ward of जनकपुर was divided", () => {
  const now = (name, ward) => {
    const unit = FORMER_UNITS.find((u) => u.district === "धनुषा" && u.name === name);
    return whereIsNow(unit, ward).map((l) => `${l.name} ${l.ward}`);
  };
  for (let w = 1; w <= 9; w++)
    assert.deepEqual(now("गोपालपुर", w), [w <= 2 ? "जनकपुरधाम उपमहानगरपालिका 19" : "क्षिरेश्वरनाथ नगरपालिका 10"]);
  const six = "लक्ष्मीनिया गाउँपालिका 6", seven = "लक्ष्मीनिया गाउँपालिका 7";
  for (const w of [2, 3, 4]) assert.deepEqual(now("लक्ष्मीपुर बगेवा", w), [six]);
  for (const w of [1, 5, 6, 7]) assert.deepEqual(now("लक्ष्मीपुर बगेवा", w), [seven]);
  // Two notices of the gazette do not agree on these.
  for (const w of [8, 9]) assert.deepEqual(now("लक्ष्मीपुर बगेवा", w), [six, seven]);
  // Its own wards must be in the places that the municipality's ward went to.
  for (const [name, ward] of [["गोपालपुर", 26], ["लक्ष्मीपुर बगेवा", 25]]) {
    const places = [...new Set([1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((w) => now(name, w)))];
    assert.deepEqual(places.sort(), now("जनकपुर", ward).sort());
  }
});

test("former: every ward there was went to one ward of today, but for the four known", () => {
  const odd = [];
  for (const u of units) {
    const wards = u.parts.flatMap((p) => p.oldWards);
    assert.ok(wards.every((w) => w >= 1 && w <= u.wards), u.name);
    for (let w = 1; w <= u.wards; w++) {
      const times = wards.filter((x) => x === w).length;
      if (times !== 1) odd.push(`${u.name} ${w}: ${times}`);
    }
  }
  assert.deepEqual(odd.sort(), ["जनकपुर 25: 2", "जनकपुर 26: 2", "देखतभुली 5: 0", "बाँसगढी 1: 2"].sort());
});

test("former: all 6,743 wards of today are made of some, in the same district", () => {
  const made = new Map(LOCAL_LEVELS.map((l) => [l.pcode, new Set()]));
  for (const u of units)
    for (const p of u.parts) {
      made.get(p.pcode).add(p.ward);
      const { district } = getLocalLevelByPcode(p.pcode);
      assert.ok(district.startsWith(u.district), `${u.name}: ${u.district}, ${district}`);
    }
  for (const l of LOCAL_LEVELS) {
    const wards = [...made.get(l.pcode)].sort((a, b) => a - b);
    assert.deepEqual(wards, Array.from({ length: l.wards }, (_, i) => i + 1), l.name);
  }
});

test("former: where a ward is now", () => {
  assert.deepEqual(now("कास्की", "थुम्की", 1), ["रूपा गाउँपालिका 1"]);
  assert.deepEqual(now("धनुषा", "जनकपुर", 26), ["जनकपुरधाम उपमहानगरपालिका 19", "क्षिरेश्वरनाथ नगरपालिका 10"]);
  assert.deepEqual(now("सप्तरी", "बोरिया", "4"), ["राजविराज नगरपालिका 16"]);
  assert.deepEqual(now("सप्तरी", "बोरिया", "४"), ["राजविराज नगरपालिका 16"]);
  assert.deepEqual(now("कञ्चनपुर", "देखतभुली", 5), []);
  assert.deepEqual(now("कास्की", "थुम्की", 10), []);
  // Through the municipality it had joined: हेम्जा 2 was पोखरा 27.
  assert.deepEqual(now("कास्की", "हेम्जा", 2), ["पोखरा महानगरपालिका 25"]);
  assert.deepEqual(now("धनुषा", "कनकपट्टी", 9), ["जनकपुरधाम उपमहानगरपालिका 17"]);
  // पाँचथर, चोकमागु 1 was फिदिम 5 (gazette of 2071-01-25); कपन 3, बुढानिलकण्ठ 12 (2071-09-28).
  assert.deepEqual(now("पाँचथर", "चोकमागु", 1), ["फिदिम नगरपालिका 5"]);
  assert.deepEqual(now("काठमाडौं", "कपन", 3), ["बुढानिलकण्ठ नगरपालिका 10"]);
  assert.deepEqual(now("कञ्चनपुर", "झलारी", 1), ["शुक्लाफाँटा नगरपालिका null"]);
});

test("former: search forgives, and is found by its own name", () => {
  // Two names that sound alike: the one spelt as typed comes first.
  assert.equal(searchFormerUnits("राजापुर गा.वि.स.")[0].name, "राजापुर");
  assert.equal(searchFormerUnits("राजपुर")[0].name, "राजपुर");
  assert.equal(searchFormerUnits("कोटा")[0].name, "कोटा");
  for (const u of FORMER_UNITS.filter((_, i) => i % 40 === 0))
    assert.equal(searchFormerUnits(u.name, { limit: 1 })[0].name, u.name);
  assert.equal(searchFormerUnits("thumki vdc")[0].name, "थुम्की");
  assert.equal(searchFormerUnits("थुम्कि गा.वि.स.")[0].name, "थुम्की");
  assert.equal(searchFormerUnits("rukumkot")[0].name, "रुकुमकोट");
  assert.equal(searchFormerUnits("शोभा रुकुम")[0].matchedOldName, "शोभा");
  assert.deepEqual(searchFormerUnits("zzzzzz"), []);
  assert.equal(searchFormerUnits("फिदिम गा.वि.स.")[0].joined, "फिदिम");
  assert.equal(searchFormerUnits("फिदिम नगरपालिका")[0].joined, undefined);
  for (const u of FORMER_UNITS)
    assert.ok(searchFormerUnits(`${u.name} ${u.district}`, { limit: 3 }).some((r) => r.name === u.name && r.district === u.district), u.name);
});

test("former: the ward number in what is typed, however it is written", () => {
  for (const text of ["थुम्की ७", "थुम्की७", "थुम्की गा.वि.स.-७, कास्की", "थुम्की गा.वि.स., वडा नं. ७", "थुम्की गाविस ७ नं. वडा", "thumki 7", "Thumki VDC-7, Kaski", "ward no. 7 thumki v.d.c.", "thumki wada 7", "thumki woda no. 7", "थुम्की व.नं. ७", "थुम्की व न ७", "थुम्की वडानं.७", "thumki w.no. 7"]) {
    const [r] = searchFormerUnits(text);
    assert.equal(r?.name, "थुम्की", text);
    assert.equal(wardIn(text, r.name), 7, text);
  }
  for (const text of ["", "थुम्की", "थुम्की वडा नं.", "थुम्की ०", "46-01-83-00001", "छ नं.बुधवारे", null]) assert.equal(wardIn(text), null, String(text));
  // Two villages have a number in their name.
  assert.equal(searchFormerUnits("जोगिनिया २")[0].name, "जोगिनिया २");
  assert.equal(wardIn("जोगिनिया २", "जोगिनिया २"), null);
  assert.equal(wardIn("जोगिनिया २ वडा ७", "जोगिनिया २"), 7);
  assert.equal(wardIn("जोगिनिया २, ७", "जोगिनिया २"), 7);
  // "joginiya 2" is the village of that number, not ward 2 of the other one.
  for (const text of ["joginiya 2", "जोगिनिया-२", "joginiya 2 ward 7"]) assert.equal(searchFormerUnits(text)[0].name, "जोगिनिया २", text);
  assert.equal(wardIn("joginiya 2", "जोगिनिया २"), null);
  assert.equal(wardIn("थुम्की ७", null), 7);
  // वडागाउँ begins with the word for a ward, and is a village.
  for (const text of ["वडागाउँ", "badagaun gulmi", "वडागाउँ वडा ७"]) assert.equal(searchFormerUnits(text)[0]?.name, "वडागाउँ", text);
  assert.notEqual(searchFormerUnits("गाउँ")[0]?.name, "वडागाउँ");
  // A ward beside the name does not change which place is found.
  const best = (text) => searchFormerUnits(text, { limit: 1 })[0];
  for (const u of FORMER_UNITS.filter((_, i) => i % 10 === 0)) {
    const place = `${u.name} ${u.kind === "village" ? "गा.वि.स." : "न.पा."}`;
    assert.deepEqual(best(`${place} वडा नं. ७, ${u.district}`), best(`${place} ${u.district}`), place);
  }
});

test("former: what was at a ward of today is whereIsNow turned round, for every ward", () => {
  const list = (district, name, ward) => whatWasHere(getLocalLevels(district).find((l) => l.name === name), ward).map((u) => `${u.name} ${u.oldWards}`);
  for (const ward of [2, "2", "२"]) assert.deepEqual(list("कास्की", "रूपा गाउँपालिका", ward), ["थुम्की 6,7,8,9"]);
  for (const ward of [0, 8, "", null, undefined, "x"]) assert.deepEqual(list("कास्की", "रूपा गाउँपालिका", ward), []);
  const key = (u, old, pcode, ward) => `${u.district}/${u.name}/${u.kind} ${old} ${pcode} ${ward}`;
  const there = units.flatMap((u) => Array.from({ length: u.wards }, (_, i) => i + 1).flatMap((w) => whereIsNow(u, w).map((l) => key(u, w, l.pcode, l.ward))));
  const back = LOCAL_LEVELS.flatMap((l) => Array.from({ length: l.wards }, (_, i) => i + 1).flatMap((w) => {
    const was = whatWasHere(l, w);
    assert.ok(was.length, `${l.name} ${w}`);
    return was.flatMap((u) => u.oldWards.map((old) => key(u, old, l.pcode, w)));
  }));
  assert.deepEqual(back.sort(), there.sort());
  // No ward in what was typed: no answer.
  for (const none of [null, undefined]) assert.deepEqual(whereIsNow(former("कास्की", "थुम्की"), none), []);
  // A search that found nothing gives nothing to ask about.
  for (const none of [null, undefined, searchFormerUnits("")[0]]) assert.deepEqual([...whereIsNow(none, 7), ...whatWasHere(none, 2)], []);
  // What it gives is the caller's own to change.
  whatWasHere(LOCAL_LEVELS[0], 1)[0].oldWards.length = 0;
  assert.ok(whatWasHere(LOCAL_LEVELS[0], 1)[0].oldWards.length);
});

test("former: Nepali written in English letters is understood", () => {
  const now = (text) => {
    const [unit] = searchFormerUnits(text);
    return unit && whereIsNow(unit, wardIn(text, unit.name)).map((l) => `${l.name} ${l.ward}`);
  };
  for (const text of ["thumki gabisa 7", "thumki ga bi sa 7", "Thumki Ga.Vi.Sa. wada no. 7, jilla Kaski", "थुम्की गा.बि.स. ७", "थुम्की गा वि स ७", "थुम्की गाबिस ७"])
    assert.deepEqual(now(text), ["रूपा गाउँपालिका 2"], text);
  for (const text of ["lekhnath 12", "lekhanath napa 12", "Lekhnath na.pa. 12, Kaski", "लेखनाथ न पा १२"])
    assert.deepEqual(now(text), ["पोखरा महानगरपालिका 30"], text);
  for (const text of ["rupa gapa", "rupa ga.pa.", "rupa gaupalika kaski"]) assert.equal(searchLocalLevels(text)[0].name, "रूपा गाउँपालिका", text);
  assert.equal(searchLocalLevels("pokhara ma na pa")[0].name, "पोखरा महानगरपालिका");
});
