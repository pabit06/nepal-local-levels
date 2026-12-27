// The village committees (गा.वि.स.) and municipalities there were until 2073-11-27
// (10 March 2017), and where each of their wards went; and the village committees that
// had joined a municipality in 2071 and 2072. See "Former villages and
// municipalities" in DATA.md.
import DISTRICTS from "./former-data.js";
import { getLocalLevelByPcode } from "./index.js";
import { createSearch, latinDigits } from "./search.js";

export { wardIn } from "./search.js";

/** "1-3,5" to [1, 2, 3, 5]. */
const numbers = (text) =>
  text.split(",").flatMap((part) => {
    const [from, to = from] = part.split("-").map(Number);
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  });

const placed = (now, wardOf = (w) => [w]) =>
  Object.entries(now).flatMap(([pcode, wards]) =>
    Object.entries(wards).flatMap(([ward, old]) => {
      const oldWards = [...new Set(numbers(old).flatMap(wardOf))].sort((a, b) => a - b);
      return oldWards.length ? [{ pcode, ward: Number(ward), oldWards }] : [];
    }),
  );

/**
 * Of a village committee that had joined a municipality: through that municipality's wards.
 * Two have a `now` of their own: the gazette says how their ward of the municipality was divided.
 */
function joinedParts(village, municipality) {
  if (village.now) return placed(village.now);
  const became = Object.fromEntries(
    Object.entries(village.became ?? {}).map(([ward, old]) => [ward, numbers(old)]),
  );
  const parts = placed(municipality.now, (w) => became[w] ?? []);
  const known = new Set(parts.flatMap((p) => p.oldWards));
  const oldWards = numbers("1-9").filter((w) => !known.has(w));
  if (!oldWards.length) return parts;
  return [...parts, ...Object.keys(municipality.now).map((pcode) => ({ pcode, ward: null, oldWards }))];
}

/** Every former village committee and municipality, with where its wards are now. */
export const FORMER_UNITS = DISTRICTS.flatMap((d) => [
  ...d.units.map((u) => ({
    name: u.name,
    kind: u.municipality ? "municipality" : "village",
    district: d.name,
    districtEn: d.nameEn,
    wards: u.wards ?? 9,
    ...(u.oldNames ? { oldNames: u.oldNames } : {}),
    parts: placed(u.now),
  })),
  ...(d.joined ?? []).map((v) => ({
    name: v.name,
    kind: "village",
    district: d.name,
    districtEn: d.nameEn,
    wards: 9,
    joined: v.into,
    parts: joinedParts(v, d.units.find((u) => u.municipality && u.name === v.into)),
  })),
]);

/**
 * Where a former ward is today: the local level and its ward. A list, because a
 * former ward may have been divided; [] when the ward is not in the gazette's list. `ward` is
 * null when only the local level is known, not the ward; then more than one local level
 * in the list means that it is in one of them, and which one is not known.
 * No unit, as when a search found nothing: [].
 */
export function whereIsNow(unit, oldWard) {
  return (unit?.parts ?? [])
    .filter((p) => p.oldWards.includes(Number(latinDigits(oldWard))))
    .map((p) => ({ ...getLocalLevelByPcode(p.pcode), ward: p.ward }));
}

/**
 * What was at one of today's wards until 2073-11-26: the former units, each with `oldWards`,
 * its wards that are in it now. A list, because most wards were made of several; [] when the
 * local level has no such ward. A village committee that had already joined a municipality is
 * not named here; the municipality is. No local level: [].
 */
export function whatWasHere(localLevel, ward) {
  const n = Number(latinDigits(ward));
  return FORMER_UNITS.filter((u) => !u.joined).flatMap((u) =>
    u.parts.filter((p) => p.pcode === localLevel?.pcode && p.ward === n).map(({ oldWards }) => ({ ...u, oldWards: [...oldWards] })),
  );
}

/**
 * Former village committees and municipalities for what a person types, best first.
 * It forgives as `searchLocalLevels` does. Suggestions: let the person choose.
 */
export const searchFormerUnits = /* @__PURE__ */ createSearch(FORMER_UNITS);
