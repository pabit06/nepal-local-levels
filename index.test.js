import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { test } from "node:test";
import { compare } from "./check.js";
import {
  LOCAL_LEVELS,
  PROVINCES,
  findLocalLevels,
  getDistrictByCitizenshipCode,
  getDistricts,
  getLocalLevelByPcode,
  getLocalLevels,
  getProvinceOfDistrict,
  searchLocalLevels,
} from "nepal-local-levels";
import { FORMER_UNITS, searchFormerUnits } from "nepal-local-levels/former";

const districts = PROVINCES.flatMap((p) => p.districts);
const count = (kind) => LOCAL_LEVELS.filter((l) => l.kind === kind).length;
const names = (list) => list.map((x) => x.name);

// Longest first: "उपमहानगरपालिका" also ends in "महानगरपालिका" and "नगरपालिका".
const KINDS = [
  ["उपमहानगरपालिका", "Sub-Metropolitan City", "sub_metropolitan"],
  ["महानगरपालिका", "Metropolitan City", "metropolitan"],
  ["गाउँपालिका", "Rural Municipality", "rural_municipality"],
  ["नगरपालिका", "Municipality", "municipality"],
];

test("7 provinces, 77 districts, 753 local levels", () => {
  assert.equal(PROVINCES.length, 7);
  assert.equal(districts.length, 77);
  assert.equal(LOCAL_LEVELS.length, 753);
});

test("6 metropolitan, 11 sub-metropolitan, 276 municipalities, 460 rural", () => {
  assert.equal(count("metropolitan"), 6);
  assert.equal(count("sub_metropolitan"), 11);
  assert.equal(count("municipality"), 276);
  assert.equal(count("rural_municipality"), 460);
});

test("local levels per province", () => {
  const per = PROVINCES.map((p) => p.districts.flatMap((d) => d.localLevels).length);
  assert.deepEqual(per, [137, 136, 119, 85, 109, 79, 88]);
});

test("the kind agrees with both names", () => {
  for (const l of LOCAL_LEVELS) {
    assert.equal(KINDS.find(([ne]) => l.name.endsWith(ne))?.[2], l.kind, l.name);
    assert.equal(KINDS.find(([, en]) => l.nameEn.endsWith(en))?.[2], l.kind, l.nameEn);
  }
});

test("Nepali names are in Devanagari, English names are not", () => {
  for (const x of [...PROVINCES, ...districts, ...LOCAL_LEVELS]) {
    assert.match(x.name, /^[\u0900-\u097F ().-]+$/, x.name);
    assert.match(x.nameEn, /^[A-Za-z' .-]+$/, x.nameEn);
  }
});

test("no district twice, and no local level twice in one district", () => {
  const squash = (s) => s.replace(/\s+/g, "");
  assert.equal(new Set(names(districts)).size, 77);
  for (const d of districts)
    assert.equal(new Set(names(d.localLevels).map(squash)).size, d.localLevels.length, d.name);
});

test("6,743 wards, between 5 and 33 in each local level", () => {
  assert.equal(LOCAL_LEVELS.reduce((sum, l) => sum + l.wards, 0), 6743);
  assert.equal(Math.min(...LOCAL_LEVELS.map((l) => l.wards)), 5);
  assert.equal(Math.max(...LOCAL_LEVELS.map((l) => l.wards)), 33);
});

test("a P-code is used once, and carries its province, district and kind", () => {
  const digit = { metropolitan: 1, sub_metropolitan: 2, municipality: 3, rural_municipality: 4 };
  assert.equal(new Set(LOCAL_LEVELS.map((l) => l.pcode)).size, 753);
  assert.equal(new Set(districts.map((d) => d.pcode)).size, 77);
  assert.equal(new Set(PROVINCES.map((p) => p.pcode)).size, 7);
  PROVINCES.forEach((p, i) => assert.equal(p.pcode, `NP0${i + 1}`));
  for (const l of LOCAL_LEVELS) {
    assert.match(l.districtPcode, new RegExp(`^${l.provincePcode}\\d\\d$`), l.name);
    assert.match(l.pcode, new RegExp(`^${l.districtPcode}${digit[l.kind]}\\d\\d$`), l.name);
  }
});

test("citizenship codes run from 01 to 77, one for each district", () => {
  const codes = districts.map((d) => d.citizenshipCode).sort();
  assert.deepEqual(codes, Array.from({ length: 77 }, (_, i) => String(i + 1).padStart(2, "0")));
  assert.equal(getDistrictByCitizenshipCode("46")?.name, "कास्की");
  // खोटाङ is the example the rules themselves give.
  assert.equal(getDistrictByCitizenshipCode("12")?.name, "खोटाङ");
  assert.equal(getDistrictByCitizenshipCode("४६")?.name, "कास्की");
  assert.equal(getDistrictByCitizenshipCode(46)?.name, "कास्की");
  assert.equal(getDistrictByCitizenshipCode(1), getDistrictByCitizenshipCode("01"));
  for (const none of ["78", 0, 78, 4.6, NaN, ""]) assert.equal(getDistrictByCitizenshipCode(none), null, String(none));
});

test("42 local levels have an old name, and none is its present name", () => {
  const old = LOCAL_LEVELS.filter((l) => l.oldNames);
  assert.equal(old.length, 42);
  for (const l of old)
    for (const o of l.oldNames) {
      assert.match(o.name, /^[\u0900-\u097F ]+$/);
      assert.match(o.nameEn, /^[A-Za-z ]+$/);
      assert.ok(!l.name.startsWith(`${o.name} `) || l.name.split(" ").length > 2, l.name);
    }
});

const first = (text) => {
  const [r] = searchLocalLevels(text);
  return r && `${r.nameEn}, ${r.districtEn}`;
};

test("search: a misspelling in either script", () => {
  assert.equal(first("pokhra"), "Pokhara Metropolitan City, Kaski");
  assert.equal(first("काठमान्डु"), "Kathmandu Metropolitan City, Kathmandu");
  assert.equal(first("बिराटनगर"), "Biratnagar Metropolitan City, Morang");
  assert.equal(first("viratnagar"), "Biratnagar Metropolitan City, Morang");
  assert.equal(first("रुपा गा.पा."), "Rupa Rural Municipality, Kaski");
});

test("search: a name spelt just as ours comes before one that only sounds like it", () => {
  const kinds = / (\S*पालिका|(Sub-Metropolitan |Metropolitan )?City|(Rural )?Municipality)$/;
  for (const l of LOCAL_LEVELS)
    for (const which of ["name", "nameEn"]) {
      const bare = l[which].replace(kinds, "");
      assert.notEqual(bare, l[which]);
      assert.equal(searchLocalLevels(bare, { limit: 1 })[0][which].replace(kinds, ""), bare);
    }
  assert.equal(searchLocalLevels("राजापुर")[0].district, "बर्दिया");
  assert.equal(searchLocalLevels("Rajapur, Bardiya")[0].district, "बर्दिया");
});

test("search: an old name says which old name it was", () => {
  const [r] = searchLocalLevels("sukidaha");
  assert.equal(r.name, "गंगादेव गाउँपालिका");
  assert.equal(r.matched, "oldName");
  assert.equal(r.matchedOldName, "सुकिदह");
  // A place that has the name today comes before one that had it once.
  const found = searchLocalLevels("महाकाली").map((x) => [x.districtEn, x.matched]);
  assert.deepEqual(found.slice(0, 2), [["Darchula", "name"], ["Kanchanpur", "oldName"]]);
});

test("search: the district settles a shared name", () => {
  assert.equal(searchLocalLevels("sunkoshi").filter((r) => r.matched === "name").length, 3);
  assert.equal(first("sunkosi sindhuli"), "Sunkoshi Rural Municipality, Sindhuli");
  assert.equal(first("सुनकोशी गाउँपालिका, सिन्धुली"), "Sunkoshi Rural Municipality, Sindhuli");
});

test("search: a district's name lists its local levels", () => {
  const r = searchLocalLevels("कास्की");
  assert.equal(r.length, 5);
  assert.ok(r.every((x) => x.matched === "district"));
});

test("search: every district's name brings all of that district, before what sounds like it", () => {
  for (const d of districts)
    for (const text of [d.name, d.nameEn, `${d.name} जिल्ला`, `${d.nameEn} district`]) {
      const found = searchLocalLevels(text, { limit: Infinity });
      const its = d.localLevels.map((l) => l.pcode);
      const at = its.map((c) => found.findIndex((r) => r.pcode === c));
      assert.ok(!at.includes(-1), text);
      // Before them only a local level that has the very same name: पर्सा in सर्लाही.
      for (const r of found.slice(0, Math.min(...at))) assert.equal(r.name.replace(/ \S*पालिका$/, ""), d.name, text);
    }
});

test("search: with the former units too, a district comes before what only sounds like it", async () => {
  const { createSearch } = await import("./search.js");
  const all = createSearch([...LOCAL_LEVELS, ...FORMER_UNITS]);
  for (const d of districts) {
    const bare = d.name.replace(/ \(.*/, "");
    const [r] = all(bare, { limit: 1 });
    assert.ok(r.district.startsWith(bare) || r.name.replace(/ \S*पालिका$/, "") === bare, `${bare}: ${r.name}`);
  }
});

test("search: a district as people write it", () => {
  const district = (text) => searchLocalLevels(text)[0]?.districtEn;
  for (const [text, name] of [["Chitwan", "Chitawan"], ["Tanahun", "Tanahu"], ["Kavre", "Kavrepalanchok"], ["काभ्रे", "Kavrepalanchok"],
    ["Udaypur", "Udayapur"], ["स्याङजा", "Syangja"], ["Makawanpur", "Makwanpur"]])
    assert.equal(district(text), name, text);
  for (const [text, count] of [["रुकुम", 9], ["Rukum", 9], ["नवलपरासी", 15], ["Nawalparasi", 15]])
    assert.equal(searchLocalLevels(text, { limit: Infinity }).filter((r) => r.matched === "district").length, count, text);
});

test("search: short forms of the kind, with or without dots and a comma", () => {
  for (const text of ["पोखरा मनपा", "पोखरा म.न.पा., कास्की"]) assert.equal(first(text), "Pokhara Metropolitan City, Kaski", text);
  for (const text of ["फिदिम नपा", "फिदिम न.पा., पाँचथर"]) assert.equal(first(text), "Phidim Municipality, Panchthar", text);
  for (const text of ["रुपा गापा, कास्की", "रुपा गा.पा., कास्की", "(रुपा गाउँपालिका)"]) assert.equal(first(text), "Rupa Rural Municipality, Kaski", text);
  // The letters of "मनपा" and "नपा" inside a name are the name's.
  for (const text of ["मनपाङ", "धनपालथान", "तीनपाटन", "गोगनपानी"]) {
    const [r] = [...searchLocalLevels(text), ...searchFormerUnits(text)];
    assert.ok(r, text);
  }
});

test("search: every local level is found by both its names", () => {
  for (const l of LOCAL_LEVELS)
    for (const text of [`${l.name} ${l.district}`, `${l.nameEn} ${l.districtEn}`])
      assert.equal(searchLocalLevels(text)[0]?.pcode, l.pcode, text);
});

test("search: nothing for nothing", () => {
  for (const text of ["", " ", "x", "123", "london", "asdfgh", "गाउँपालिका"])
    assert.deepEqual(searchLocalLevels(text), [], text);
  assert.equal(searchLocalLevels("po", { limit: 1 }).length, 1);
});

test("former-data.js holds what former.json holds", async () => {
  const json = JSON.parse(readFileSync(new URL("former.json", import.meta.url), "utf8"));
  assert.deepEqual((await import("./former-data.js")).default, json);
});

test("the Excel files hold what the lists hold", async () => {
  const { localLevels, formerWards, workbook } = await import("./build-excel.js");
  const levels = localLevels(), wards = formerWards();
  assert.equal(levels.rows.length, 753);
  assert.ok([levels, wards].every((l) => l.rows.every((r) => r.length === l.columns.length)));
  // Every former ward has a row, and what it says is what whereIsNow says.
  const key = (r) => r.slice(0, 4).join("|");
  assert.equal(new Set(wards.rows.map(key)).size, FORMER_UNITS.reduce((n, u) => n + u.wards, 0));
  assert.deepEqual(wards.rows.filter((r) => key(r) === "कास्की|थुम्की|गा.वि.स.|7").map((r) => r.slice(4, 6)), [["रूपा गाउँपालिका", 2]]);
  // Forgetting to run the build leaves an old file behind.
  for (const [file, list] of [["local-levels", levels], ["former-wards", wards]]) {
    // Unpacked first: another version of Node may pack the same text differently.
    const texts = (bytes) => {
      const all = [];
      for (let at = 0; bytes.readUInt32LE(at) === 0x04034b50; ) {
        const start = at + 30 + bytes.readUInt16LE(at + 26), end = start + bytes.readUInt32LE(at + 18);
        all.push(inflateRawSync(bytes.subarray(start, end)).toString());
        at = end;
      }
      return all;
    };
    const saved = readFileSync(new URL(`excel/${file}.xlsx`, import.meta.url));
    assert.equal(texts(saved).length, 11);
    assert.ok(texts(saved).some((t) => t.includes("<dc:creator>Prem Bhandari</dc:creator>")), file);
    assert.ok(texts(saved).join() === texts(workbook(list)).join(), `${file}.xlsx is old: npm run build`);
  }
});

test("data.js holds what data.json holds", () => {
  const json = JSON.parse(readFileSync(new URL("data.json", import.meta.url), "utf8"));
  assert.deepEqual(PROVINCES, json);
});

test("lookups take a Nepali or an English name", () => {
  assert.equal(getDistricts("गण्डकी प्रदेश").length, 11);
  assert.deepEqual(getDistricts("gandaki province"), getDistricts("गण्डकी प्रदेश"));
  assert.equal(getLocalLevels("कास्की").length, 5);
  assert.deepEqual(getLocalLevels(" Kaski "), getLocalLevels("कास्की"));
  assert.equal(getProvinceOfDistrict("Kaski")?.nameEn, "Gandaki Province");
  const [pokhara] = findLocalLevels("Pokhara Metropolitan City");
  assert.equal(pokhara?.kind, "metropolitan");
  assert.equal(pokhara?.wards, 33);
  assert.equal(getLocalLevelByPcode(pokhara.pcode), pokhara);
});

test("a list that is returned is the caller's own: sorting it changes nothing here", () => {
  for (const list of [() => getLocalLevels("कास्की"), () => getDistricts("गण्डकी प्रदेश")]) {
    const before = names(list());
    list().reverse().pop();
    assert.deepEqual(names(list()), before);
  }
});

test("a pasted name is the same name: joiners, letters written in two parts, spaces", () => {
  assert.equal(getLocalLevels("कास्की\u200d ").length, 5);
  assert.equal(getLocalLevels(" बाँके".normalize("NFD")).length, 8);
});

test("a name used in several districts returns them all", () => {
  assert.equal(findLocalLevels("सुनकोशी गाउँपालिका").length, 3);
});

test("an unknown name is empty, never a guess", () => {
  for (const nothing of [null, undefined, ""]) {
    assert.deepEqual(getDistricts(nothing), []);
    assert.deepEqual(getLocalLevels(nothing), []);
    assert.deepEqual(findLocalLevels(nothing), []);
    assert.equal(getProvinceOfDistrict(nothing), null);
  }
  assert.deepEqual(getDistricts("x"), []);
  assert.deepEqual(getLocalLevels("x"), []);
  assert.equal(getProvinceOfDistrict("x"), null);
  assert.deepEqual(findLocalLevels("x"), []);
  assert.equal(getLocalLevelByPcode("x"), null);
});

test("the page has a dot for every local level, in Nepal, and is built from this data", () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const points = JSON.parse(read("site/points.json"));
  assert.deepEqual(Object.keys(points).sort(), LOCAL_LEVELS.map((l) => l.pcode).sort());
  for (const [x, y] of Object.values(points)) assert.ok(x > 80 && x < 88.3 && y > 26.3 && y < 30.5);
  const page = read("site/index.html");
  for (const l of LOCAL_LEVELS) assert.ok(page.includes(`"name": "${l.name}", "nameEn": "${l.nameEn}", "kind": "${l.kind}", "wards": ${l.wards}, "pcode": "${l.pcode}"`), l.name);
  // The links people have sent must go on working: a code of its own for each, never changed.
  const codeOf = new Function(`${page.match(/^const codeOf = [^]*?^};$/m)[0]} return codeOf;`)();
  assert.equal(new Set(FORMER_UNITS.map(codeOf)).size, FORMER_UNITS.length);
  assert.equal(codeOf(FORMER_UNITS.find((u) => u.name === "थुम्की")), "ogp7l6");
  // Every ward of today was something before, so the page can say what.
  const known = new Set(FORMER_UNITS.filter((u) => !u.joined).flatMap((u) => u.parts.map((p) => `${p.pcode} ${p.ward}`)));
  for (const l of LOCAL_LEVELS) for (let w = 1; w <= l.wards; w++) assert.ok(known.has(`${l.pcode} ${w}`), `${l.name} ${w}`);
  assert.ok(!/src="http|@import|url\(http/.test(page), "the page must not load anything from the network");
  // The picture shown when the link is shared: there, of the size it says, and put on the web.
  const picture = readFileSync(new URL("site/share.png", import.meta.url));
  const said = ["width", "height"].map((side) => Number(page.match(`og:image:${side}" content="(\\d+)"`)[1]));
  assert.deepEqual([picture.readUInt32BE(16), picture.readUInt32BE(20)], said);
  assert.match(page, /og:image" content="https:\/\/pabit06\.github\.io\/nepal-local-levels\/share\.png"/);
  assert.match(read(".github/workflows/page.yml"), /cp .*site\/share\.png.* _site\//);
});

test("the check against the Election Commission sees every sort of change", () => {
  const ours = () => JSON.parse(readFileSync(new URL("data.json", import.meta.url), "utf8"));
  // Four tables shaped as the Commission's, written from our own data.
  const tables = (provinces) => {
    const t = { states: [], districts: [], localLevels: [], posts: [] };
    let id = 0;
    for (const p of provinces) {
      const state = ++id;
      t.states.push({ id: state, name: p.name });
      for (const d of p.districts) {
        const district = ++id;
        t.districts.push({ id: district, name: d.name, parentId: state });
        for (const l of d.localLevels) {
          t.localLevels.push({ id: ++id, name: l.name, parentId: district });
          t.posts.push({ vdc: String(id), postid: "5", wards: Array.from({ length: l.wards }, (_, i) => String(i + 1)) });
        }
      }
    }
    return t;
  };
  const theirs = tables(ours());
  const after = (change) => { const data = ours(); change(data); return compare(data, theirs); };
  const clean = compare(ours(), theirs);
  assert.ok(clean.same);
  assert.deepEqual(clean.checked, { provinces: 7, districts: 77, localLevels: 753, wards: 6743 });
  assert.equal(clean.spelling.length, 0);

  // Every local level in turn: one ward more, and one row gone.
  const data = ours();
  for (const d of data.flatMap((p) => p.districts))
    for (const l of [...d.localLevels]) {
      const one = [{ ...data.find((p) => p.districts.includes(d)), districts: [d] }];
      const part = tables(one);
      l.wards++;
      assert.equal(compare(one, part).wards.length, 1, l.name);
      l.wards--;
      const all = d.localLevels;
      d.localLevels = all.filter((x) => x !== l);
      const less = compare(one, part);
      assert.ok(!less.same && less.missing.length === 1, l.name);
      d.localLevels = all;
    }

  const kaski = (p) => p.flatMap((x) => x.districts).find((d) => d.name === "कास्की");
  const kind = after((p) => { kaski(p).localLevels.at(-1).kind = "municipality"; });
  assert.deepEqual([kind.same, kind.kind.length], [false, 1]);
  const renamed = after((p) => { kaski(p).localLevels.at(-1).name = "अर्कै ठाउँ गाउँपालिका"; });
  assert.deepEqual([renamed.missing.length, renamed.extra.length], [1, 1]);
  const moved = after((p) => { const all = p[0].districts; all[1].localLevels.push(all[0].localLevels.pop()); });
  assert.deepEqual([moved.missing.length, moved.extra.length], [1, 1]);
  const spelt = after((p) => { kaski(p).localLevels.at(-1).name = "रुपा गाउँपालिका"; });
  assert.deepEqual([spelt.same, spelt.spelling.length], [true, 1]);
});

test("the version and its date are the same everywhere they are written", () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const { version } = JSON.parse(read("package.json"));
  const [, latest, date] = read("CHANGELOG.md").match(/^## (\d+\.\d+\.\d+), (\d{4}-\d\d-\d\d)$/m);
  assert.equal(latest, version);
  const citation = read("CITATION.cff");
  assert.equal(citation.match(/^version: (.+)$/m)[1], version);
  assert.equal(citation.match(/^date-released: "(.+)"$/m)[1], date);
  const orcid = citation.match(/orcid: (.+)$/m)[1];
  for (const file of ["README.md", "README.ne.md"]) {
    const text = read(file);
    assert.equal(text.match(/nepal-local-levels#v([\d.]+)/)[1], version, file);
    assert.equal(text.match(/\(Version ([\d.]+)\)/)[1], version, file);
    assert.ok(text.includes(`(${orcid})`), file);
  }
});

test("every example in the READMEs gives what it says, and every link leads somewhere", async () => {
  const module = { ...(await import("./index.js")), ...(await import("./former.js")) };
  const run = (code) => new Function(...Object.keys(module), code)(...Object.values(module));
  for (const file of ["README.md", "README.ne.md", "DATA.md"]) {
    const text = readFileSync(new URL(file, import.meta.url), "utf8");
    let seen = 0;
    for (const [, block] of text.matchAll(/```js\n([\s\S]*?)```/g)) {
      let before = "";
      // A statement, then what it gives: "…" where a list goes on.
      for (const [, line, comment] of block.replace(/^import .*\n/gm, "").matchAll(/^((?!\/\/).+?;)[ \n]*((?:\/\/.*\n)*)/gm)) {
        if (!comment) { before += `${line}\n`; continue; }
        const said = run(`return ${comment.replace(/^\/\/ ?/gm, "").replace(", …", "").trim().replace(/^\{[\s\S]*\}$/, "($&)")}`);
        const got = run(`${before}return ${line}`);
        assert.deepEqual(comment.includes("…") ? got.slice(0, said.length) : got, said, `${file}: ${line}`);
        seen++;
      }
    }
    if (file !== "DATA.md") assert.equal(seen, 12, file);
    const anchors = [...text.matchAll(/^#+ (.+)$/gm)].map(([, h]) => h.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s-]/gu, "").replace(/\s/g, "-"));
    for (const [, to] of text.matchAll(/\]\(([^)]+)\)/g))
      if (to.startsWith("#")) assert.ok(anchors.includes(to.slice(1)), `${file}: ${to}`);
      else if (!to.startsWith("http")) assert.ok(existsSync(new URL(to, import.meta.url)), `${file}: ${to}`);
  }
});

