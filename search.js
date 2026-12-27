// Finds a local level from what a person types: either script, a misspelling, an old
// name, with or without the kind ("गा.पा.", "Municipality") and the district.

const CONSONANTS = {
  क: "k", ख: "k", ग: "g", घ: "g", ङ: "n", च: "c", छ: "c", ज: "j", झ: "j", ञ: "n",
  ट: "t", ठ: "t", ड: "d", ढ: "d", ण: "n", त: "t", थ: "t", द: "d", ध: "d", न: "n",
  प: "p", फ: "f", ब: "b", भ: "b", म: "m", य: "i", र: "r", ल: "l", व: "b",
  श: "s", ष: "s", स: "s", ह: "h",
};
const VOWELS = {
  अ: "a", आ: "a", इ: "i", ई: "i", उ: "u", ऊ: "u", ऋ: "ri", ए: "e", ऐ: "ai", ओ: "o", औ: "au",
};
const SIGNS = {
  "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri", "े": "e", "ै": "ai",
  "ो": "o", "ौ": "au", "्": "",
};

function romanise(word) {
  let out = "";
  for (let i = 0; i < word.length; i++) {
    const c = word[i];
    if (CONSONANTS[c]) {
      const next = word[i + 1];
      out += CONSONANTS[c];
      // A consonant carries "a" unless a sign follows it or the word ends.
      if (next !== undefined && SIGNS[next] === undefined) out += "a";
    } else if (VOWELS[c]) out += VOWELS[c];
    else if (SIGNS[c] !== undefined) out += SIGNS[c];
    else if (c === "ं") out += "n";
    else if (/[a-z]/.test(c)) out += c;
  }
  return out;
}

/** One rough sound key for both scripts: "Pokhara", "pokhra" and "पोखरा" come out close. */
function soundKey(word) {
  const latin = word
    .replace(/ksh/g, "ks").replace(/x/g, "ks").replace(/ck/g, "k").replace(/chh?/g, "c")
    .replace(/ph/g, "f").replace(/([kgtdbjs])h/g, "$1").replace(/[vw]/g, "b")
    .replace(/z/g, "j").replace(/q/g, "k").replace(/y/g, "i").replace(/ee/g, "i")
    .replace(/oo/g, "u").replace(/ou/g, "au");
  return romanise(latin)
    .replace(/n[gk](?![aeiou])/g, "n").replace(/(.)\1+/g, "$1")
    .replace(/(..)a$/, "$1");
}

// Nepali is also written in English letters: "ga bi sa", "gabisa", "na.pa.".
// "मनपा" and "नपा" without dots only as words of their own: they are inside मनपाङ and धनपालथान.
const KIND_WORDS = [
  [/(गा[उऊ]ँ?\s*[वब]िकास\s*समित[िी]|गा\.?\s*[वब][िी]\.?\s*स\.?(?=\s|$)|\bgau?n?\s*[bv]ikas\s*samiti\b|\bga[\s.]*[bv]i[\s.]*sa?\.?(?=\s|$)|\bv\.?\s?d\.?\s?c\.?(?=\s|$)|\bvillage\s+development\s+committee\b)/g, "village"],
  [/(उप[\s-]*महानगरपालिका|उप\.?\s*म\.?\s*न\.?\s*पा\.?|\bu(pa)?[\s.]*ma[\s.]*na[\s.]*pa\.?(?=\s|$)|\bsub[\s-]*metropolitan(\s+city)?\b|\bupa[\s-]*mahanagar\s*palika\b)/g, "sub_metropolitan"],
  [/(महानगरपालिका|म\.\s*न\.\s*पा\.?|(^|\s)म\s*न\s*पा(?=\s|$)|\bma[\s.]*na[\s.]*pa\.?(?=\s|$)|\bmetropolitan(\s+city)?\b|\bmahanagar\s*palika\b)/g, "metropolitan"],
  [/(गाउँपालिका|गाँउपालिका|गाउपालिका|गा\.?\s*पा\.?(?=\s|$)|\brural\s+municipality\b|\bga+u?n?\s*palika\b|\bga[\s.]*pa\.?(?=\s|$)|\br\.?m\.?(?=\s|$))/g, "rural_municipality"],
  [/(नगरपालिका|न\.\s*पा\.?|(^|\s)न\s*पा(?=\s|$)|\bna[\s.]*pa\.?(?=\s|$)|\bmunicipality\b|\bnagar\s*palika\b)/g, "municipality"],
];

// "वडा नं. ७", "व.नं. ७", "७ नं. वडा", "ward no. 7", "wada 7", "-7"; and the ward's word with
// no number yet. The word must end there: वडागाउँ is a village.
const NUMBER = "(?:नं|नम्बर|नम्वर|न|no|number|#)";
const LETTER = "a-z\\u0900-\\u097f";
const WARD_WORD = `(?:वडा|वार्ड|ward|wada|woda|vada|oda)(?:[\\s.:-]*${NUMBER}(?![${LETTER}])|(?![${LETTER}]))`;
const WARD_SHORT = `[वw][\\s.]*${NUMBER}(?=[\\s.:-]*(?:[0-9]|$))`;
const WARD_THEN = new RegExp(`(?:^|[^${LETTER}])(?:${WARD_WORD}|${WARD_SHORT})[\\s.:-]*`, "g");
const WARD_SAID = new RegExp(`${WARD_THEN.source}([0-9]+)`);
const THEN_NUMBER = new RegExp(`([0-9])[\\s.]*${NUMBER}(?![${LETTER}])`, "g");
const BEFORE_NUMBER = new RegExp(`(^|[\\s-])${NUMBER}[\\s.:]*(?=[0-9])`, "g");
const withoutWard = (text) =>
  text.replace(WARD_THEN, " ").replace(THEN_NUMBER, "$1 ").replace(BEFORE_NUMBER, " ").replace(/[-–]*[0-9]+[-–.]*/g, " ");

const DISTRICT_WORDS = /(^|\s)(जिल्ला|district|dist\.?|jilla|jila|zilla|zila)(?=\s|$)/g;
// No place with its kind and its district is longer than this; more is some other text.
const MOST_WORDS = 12;

/** The same letters written the same way: no joiners, one form of each. */
export const plainText = (text) => text.normalize("NFC").replace(/[\u200b-\u200d\ufeff]/g, "");

/** "४६" to "46". What is not text is left as it is. */
export const latinDigits = (value) =>
  typeof value === "string" ? value.replace(/[०-९]/g, (d) => "०१२३४५६७८९".indexOf(d)) : value;

/**
 * The ward number in what a person typed: 7 in "थुम्की ७" and in "Thumki VDC, ward no. 7";
 * null when there is none, or when it is not clear which number it is. A number that is
 * part of the place's own `name` (जोगिनिया १) is not taken for a ward.
 */
export function wardIn(text, name = "") {
  const plain = latinDigits(plainText(String(text ?? ""))).toLowerCase();
  const said = plain.match(WARD_SAID);
  const numbers = plain.match(/[0-9]+/g) ?? [];
  for (const own of latinDigits(String(name ?? "")).match(/[0-9]+/g) ?? []) {
    const at = numbers.indexOf(own);
    if (at >= 0) numbers.splice(at, 1);
  }
  const ward = Number(said ? said[1] : numbers.length === 1 ? numbers[0] : 0);
  return ward >= 1 && ward <= 99 ? ward : null;
}

function read(text) {
  const latin = latinDigits(plainText(text)).toLowerCase().replace(/[,;()/]/g, " ");
  let rest = withoutWard(latin).replace(DISTRICT_WORDS, " ");
  let kind;
  for (const [pattern, name] of KIND_WORDS) {
    const without = rest.replace(pattern, " ");
    if (without !== rest) kind ??= name;
    rest = without;
  }
  const words = rest.split(/[^a-z\u0900-\u0963\u0970-\u097f]+/).filter(Boolean).slice(0, MOST_WORDS);
  return { kind, words, key: words.map(soundKey).join("") };
}

const isVowel = (c) => c === "a" || c === "e" || c === "i" || c === "o" || c === "u";
const slip = (c) => (c === "a" ? 0.4 : c === "h" ? 0.5 : isVowel(c) ? 0.7 : 1);

/** How far two keys are apart. A vowel slip costs less than a consonant, "a" least. */
function distance(a, b, stop) {
  let before = null;
  let row = [0];
  for (let j = 1; j <= b.length; j++) row[j] = row[j - 1] + slip(b[j - 1]);
  const slips = Array.from(b, slip);
  for (let i = 1; i <= a.length; i++) {
    const x = a[i - 1];
    const lost = slip(x);
    const next = [row[0] + lost];
    let least = next[0];
    for (let j = 1; j <= b.length; j++) {
      const y = b[j - 1];
      const swap = x === y ? 0 : isVowel(x) && isVowel(y) ? 0.5 : 1;
      let cost = Math.min(row[j - 1] + swap, row[j] + lost, next[j - 1] + slips[j - 1]);
      if (before && i > 1 && j > 1 && x === b[j - 2] && y === a[i - 2])
        cost = Math.min(cost, before[j - 2] + 0.8);
      next[j] = cost;
      if (cost < least) least = cost;
    }
    if (least > stop) return Infinity;
    before = row;
    row = next;
  }
  return row[b.length];
}

/** 0 is the same name; null is not a match. */
function compare(query, name) {
  if (!query) return null;
  if (query === name.key) return 0;
  const allowed = query.length < 3 ? 0 : Math.min(2.4, query.length * 0.27);
  // A letter more or less costs 0.4 at least: a name much longer or shorter cannot be it.
  const far = (key) => Math.abs(query.length - key.length) * 0.4 > allowed + 0.1 * query.length;
  let best = far(name.key) ? Infinity : distance(query, name.key, allowed) / query.length;
  // The start of the name, as it is typed; then any later word of it.
  if (query.length >= 2 && name.key.startsWith(query)) best = Math.min(best, 0.12);
  for (const part of name.parts) {
    if (query.length >= 2 && part === query) best = Math.min(best, 0.1);
    else if (query.length >= 3 && part.startsWith(query)) best = Math.min(best, 0.16);
    else if (query.length >= 5 && !far(part))
      best = Math.min(best, distance(query, part, allowed) / query.length + 0.1);
  }
  return best * query.length <= allowed + 0.1 * query.length || best <= 0.16 ? best : null;
}

const nameOf = (text) => {
  const { words } = read(text);
  const keys = words.map(soundKey);
  return {
    spelt: words.join(" "),
    key: keys.join(""),
    parts: keys.length > 1 ? keys.map((_, i) => keys.slice(i).join("")).slice(1).concat(keys) : [],
  };
};

const SIZE = { metropolitan: 0, sub_metropolitan: 1, municipality: 2, rural_municipality: 3, village: 4 };

// The two halves of रुकुम and of नवलपरासी are known by the undivided name too.
const districtNames = ({ district, districtEn }) =>
  [...new Set([district, districtEn, district.replace(/\s*\(.*/, "")])].map(nameOf);

/** How well the whole text is a district's name; 0 for its own, null for no match. */
function compareDistrict(query, keys) {
  if (keys.includes(query)) return 0;
  if (query.length < 4) return null;
  if (keys.some((d) => d.startsWith(query))) return 0.1;
  const near = Math.min(...keys.map((d) => distance(query, d, query.length * 0.15)));
  return near === Infinity ? null : near / query.length;
}

export function createSearch(levels) {
  let index;
  const build = () =>
    levels.map((level) => {
      const districts = districtNames(level);
      return {
        level,
        now: [level.name, level.nameEn].filter(Boolean).map(nameOf),
        old: (level.oldNames ?? []).map((o) => ({
          name: o.name,
          keys: [o.name, o.nameEn].filter(Boolean).map(nameOf),
        })),
        district: districts.map((d) => d.key),
        districtSpelt: districts.map((d) => d.spelt),
      };
    });
  const best = (query, names) => {
    let least = null;
    for (const n of names) {
      const c = compare(query, n);
      if (c !== null && (least === null || c < least)) least = c;
    }
    return least;
  };

  return function searchLocalLevels(text, { limit = 10 } = {}) {
    index ??= build();
    const { kind, words, key } = read(String(text));
    if (words.join("").length < 2) return [];

    const spelt = words.join(" ");
    const isDistrict = index.some((row) => row.districtSpelt.includes(spelt));
    // The whole text as a name; and, with two words or more, one end of it as the district.
    const readings = [{ name: key }];
    for (let i = 1; i < words.length; i++) {
      const head = words.slice(0, i).map(soundKey).join("");
      const tail = words.slice(i).map(soundKey).join("");
      readings.push({ name: head, district: tail, near: new Map() }, { name: tail, district: head, near: new Map() });
    }

    // The districts are few, the places many: each district is compared once.
    const isNear = ({ district, near }, row) => {
      const id = row.level.district;
      if (!near.has(id))
        near.set(id, district.length >= 3 && row.district.some((d) => distance(district, d, district.length * 0.2) !== Infinity));
      return near.get(id);
    };

    const asDistrict = new Map();
    const found = [];
    for (const row of index) {
      let hit = null;
      const keep = (cost, matched, oldName) => {
        if (!hit || cost < hit.cost) hit = { cost, matched, oldName };
      };
      for (const reading of readings) {
        const { name } = reading;
        if (reading.district && !isNear(reading, row)) continue;
        const now = best(name, row.now);
        if (now !== null) keep(now, "name");
        for (const o of row.old) {
          const was = best(name, o.keys);
          if (was !== null) keep(was + 0.05, "oldName", o.name);
        }
      }
      // The same sound, not the same letters: दाना for दाङ. The district spelt so is nearer.
      if (isDistrict && hit?.cost === 0 && !row.now.some((n) => n.spelt === spelt)) hit.cost = 0.045;
      // All of a district comes just after a place of that very name, before what only
      // sounds like it.
      const { district } = row.level;
      if (!asDistrict.has(district)) asDistrict.set(district, compareDistrict(key, row.district));
      const its = asDistrict.get(district);
      if (its !== null) {
        if (!hit || hit.cost > 0.16) hit = { cost: its + 0.04, matched: "district" };
        else hit.cost = Math.min(hit.cost, its + 0.04);
      }
      if (hit) {
        if (kind && kind !== row.level.kind) hit.cost += 0.08;
        found.push({ row, ...hit });
      }
    }
    // Of two as near, today's before a former one (which has `parts`), then the one spelt
    // just as typed (राजापुर, not राजपुर), then the larger kind.
    const former = (f) => (f.row.level.parts ? 1 : 0);
    // जोगिनिया १ and जोगिनिया २ are two villages: "joginiya 2" means the second.
    const number = latinDigits(plainText(String(text))).toLowerCase().replace(WARD_SAID, " ").match(/[0-9]+/)?.[0];
    const numbered = (f) => {
      const own = latinDigits(f.row.level.name).match(/[0-9]+/)?.[0];
      return own && own !== number ? 1 : 0;
    };
    // Without the kind: "राजापुर" is राजापुर नगरपालिका, though राजपुर sounds the same.
    const other = (f) => (f.row.now.some((n) => n.spelt && ` ${spelt} `.includes(` ${n.spelt} `)) ? 0 : 1);
    found.sort(
      (a, b) =>
        a.cost - b.cost ||
        former(a) - former(b) ||
        numbered(a) - numbered(b) ||
        other(a) - other(b) ||
        SIZE[a.row.level.kind] - SIZE[b.row.level.kind],
    );
    // A clear answer hides the far-fetched ones.
    const edge = found.length && found[0].cost <= 0.05 ? 0.2 : Infinity;
    return found
      .filter((f) => f.cost <= edge)
      .slice(0, limit)
      .map(({ row, matched, oldName }) => ({
        ...row.level,
        matched,
        ...(oldName ? { matchedOldName: oldName } : {}),
      }));
  };
}
