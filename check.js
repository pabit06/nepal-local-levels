// Asks the Election Commission of Nepal for its own list and compares it with ours.
//   npm run check                 the result, and every difference that matters
//   npm run check -- --spelling   the names spelt in another way too
//   npm run check -- --from DIR   read the four files from a folder, not the network
// Ends with 0 when all is the same, 1 when something differs, 2 when it could not check.
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const SITE = "https://result.election.gov.np/JSONFiles/Election2079/Local/";
const FILES = {
  states: "Lookup/states.json",
  districts: "Lookup/districts.json",
  localLevels: "Lookup/localbodies.json",
  posts: "VdcPost.json",
};
const WARD_CHAIR = "5"; // वडा अध्यक्ष: every ward elects one
// Without the last ा: the Commission writes प्रसौनी गाउँपालिक.
const KINDS = [
  ["उपमहानगरपालिक", "sub_metropolitan"],
  ["महानगरपालिक", "metropolitan"],
  ["गाउँपालिक", "rural_municipality"],
  ["नगरपालिक", "municipality"],
];

// The two lists share no number, so rows are paired by name. The search in this package
// is not used for that: a check should not lean on what it checks.
const LIKE = 0.5;
const tidy = (s) => s.normalize("NFC").replace(/[\u200c\u200d]/g, "").replace(/\s+/g, " ").trim();
const split = (full) => {
  const name = tidy(full);
  const kind = KINDS.find(([word]) => name.endsWith(word) || name.endsWith(`${word}ा`));
  return kind ? { bare: name.slice(0, name.lastIndexOf(kind[0])).trim(), kind: kind[1] } : { bare: name, kind: null };
};
// Letters often written for one another, so that they do not count as a difference.
const SAME = Object.fromEntries(["वब", "\u0940\u093f", "\u0942\u0941", "ईइ", "ऊउ", "शस", "षस", "णन"].map(([a, b]) => [a, b]));
const fold = (s) =>
  [...tidy(s).replace(/[ङञणनम]्(?=[क-ह])/g, "ं").replace(/ँ/g, "ं").replace(/[\s़्-]/g, "")]
    .map((c) => SAME[c] ?? c)
    .join("");
function likeness(a, b) {
  const [s, t] = [fold(a), fold(b)];
  let row = Array.from({ length: t.length + 1 }, (_, i) => i);
  for (let i = 1; i <= s.length; i++) {
    const next = [i];
    for (let j = 1; j <= t.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1));
    row = next;
  }
  return 1 - row[t.length] / Math.max(s.length, t.length, 1);
}
/** One to one, the likest first. What finds no partner is left over. */
function pair(ours, theirs, name) {
  const all = ours.flatMap((a) => theirs.map((b) => ({ a, b, like: likeness(name(a), name(b)) })));
  const pairs = [];
  const used = new Set();
  for (const p of all.sort((x, y) => y.like - x.like)) {
    if (p.like < LIKE || used.has(p.a) || used.has(p.b)) continue;
    used.add(p.a).add(p.b);
    pairs.push(p);
  }
  return { pairs, onlyOurs: ours.filter((a) => !used.has(a)), onlyTheirs: theirs.filter((b) => !used.has(b)) };
}

/** Compares our provinces with the Commission's four tables. */
export function compare(provinces, { states, districts, localLevels, posts }) {
  const wards = new Map();
  for (const post of posts) if (post.postid === WARD_CHAIR) wards.set(String(post.vdc), new Set(post.wards).size);
  const found = { missing: [], extra: [], kind: [], wards: [], spelling: [], checked: { provinces: 0, districts: 0, localLevels: 0, wards: 0 } };

  const top = pair(provinces, states, (x) => x.name);
  for (const p of top.onlyOurs) found.extra.push(p.name);
  for (const s of top.onlyTheirs) found.missing.push(s.name);
  for (const { a: p, b: state } of top.pairs) {
    found.checked.provinces++;
    const mid = pair(p.districts, districts.filter((d) => d.parentId === state.id), (x) => x.name);
    for (const d of mid.onlyOurs) found.extra.push(`${d.name}, ${p.name}`);
    for (const d of mid.onlyTheirs) found.missing.push(`${d.name}, ${p.name}`);
    for (const { a: d, b: district } of mid.pairs) {
      found.checked.districts++;
      if (tidy(d.name) !== tidy(district.name)) found.spelling.push({ district: true, where: p.name, ours: d.name, theirs: tidy(district.name) });
      const low = pair(d.localLevels, localLevels.filter((l) => l.parentId === district.id), (x) => split(x.name).bare);
      for (const l of low.onlyOurs) found.extra.push(`${l.name}, ${d.name}`);
      for (const l of low.onlyTheirs) found.missing.push(`${tidy(l.name)}, ${d.name}`);
      for (const { a: l, b: other } of low.pairs) {
        found.checked.localLevels++;
        const theirs = split(other.name);
        if (l.kind !== theirs.kind) found.kind.push({ where: d.name, name: l.name, ours: l.kind, theirs: theirs.kind ?? tidy(other.name) });
        const count = wards.get(String(other.id)) ?? 0;
        found.checked.wards += l.wards;
        if (l.wards !== count) found.wards.push({ where: d.name, name: l.name, ours: l.wards, theirs: count });
        if (split(l.name).bare !== theirs.bare) found.spelling.push({ where: d.name, ours: split(l.name).bare, theirs: theirs.bare });
      }
    }
  }
  found.same = !(found.missing.length + found.extra.length + found.kind.length + found.wards.length);
  return found;
}

async function read(from) {
  const entries = Object.entries(FILES).map(async ([key, file]) => {
    if (from) return [key, JSON.parse(readFileSync(path.join(from, path.basename(file)), "utf8").replace(/^\uFEFF/, ""))];
    const answer = await fetch(SITE + file, { signal: AbortSignal.timeout(30_000) });
    if (!answer.ok) throw new Error(`${SITE + file} answered ${answer.status}`);
    return [key, await answer.json()];
  });
  const tables = Object.fromEntries(await Promise.all(entries));
  for (const [key, rows] of Object.entries(tables)) if (!Array.isArray(rows) || !rows.length) throw new Error(`the ${key} table is empty`);
  return tables;
}

async function main(args) {
  const at = args.indexOf("--from");
  const from = at < 0 ? null : args[at + 1];
  const unknown = args.filter((a, i) => a !== "--spelling" && a !== "--from" && !(at >= 0 && i === at + 1));
  if (unknown.length || (at >= 0 && !from)) throw new Error("use: npm run check -- [--spelling] [--from DIR]");
  const ours = JSON.parse(readFileSync(new URL("data.json", import.meta.url), "utf8"));
  console.log(from ? `Reading the Election Commission's files from ${from}` : `Asking ${new URL(SITE).host} ...`);
  const found = compare(ours, await read(from));
  const { checked } = found;
  const line = (label, list, show) => {
    console.log(`${list.length ? "✗" : "✓"} ${label}: ${list.length}`);
    for (const x of list) console.log(`    ${show(x)}`);
  };
  console.log(`\nCompared ${checked.provinces} provinces, ${checked.districts} districts, ${checked.localLevels} local levels, ${checked.wards.toLocaleString("en")} wards.\n`);
  line("In their list, not in ours", found.missing, (x) => x);
  line("In ours, not in theirs", found.extra, (x) => x);
  line("Of another kind", found.kind, (x) => `${x.name}, ${x.where}: theirs is ${x.theirs}`);
  line("Another number of wards", found.wards, (x) => `${x.name}, ${x.where}: ours ${x.ours}, theirs ${x.theirs}`);
  const spelt = found.spelling.filter((x) => x.district).length;
  console.log(`  Spelt in another way: ${spelt} districts, ${found.spelling.length - spelt} local levels${args.includes("--spelling") ? "" : " (add --spelling to see them)"}`);
  if (args.includes("--spelling")) for (const x of found.spelling) console.log(`    ${x.ours} | ${x.theirs} | ${x.where}`);
  console.log(found.same ? "\nThe two lists are the same. Spelling is not counted." : "\nThe two lists differ.");
  return found.same ? 0 : 1;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (code) => { process.exitCode = code; },
    (error) => {
      console.error(`Could not check: ${error.message}${error.cause ? ` (${error.cause.code ?? error.cause.message})` : ""}`);
      process.exitCode = 2;
    },
  );
}
