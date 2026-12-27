import PROVINCES from "./data.js";
import { createSearch, latinDigits, plainText } from "./search.js";

export { PROVINCES };

const key = (name) => plainText(String(name ?? "")).trim().replace(/\s+/g, " ").toLowerCase();
const named = (item, name) =>
  key(item.name) === key(name) || key(item.nameEn) === key(name);

/** Every local level in one flat list, each with its district and province. */
export const LOCAL_LEVELS = PROVINCES.flatMap((p) =>
  p.districts.flatMap((d) =>
    d.localLevels.map((l) => ({
      ...l,
      district: d.name,
      districtEn: d.nameEn,
      districtPcode: d.pcode,
      districtCitizenshipCode: d.citizenshipCode,
      province: p.name,
      provinceEn: p.nameEn,
      provincePcode: p.pcode,
    })),
  ),
);

/** The districts of a province, named in Nepali or English. Unknown name: []. */
export function getDistricts(province) {
  return [...(PROVINCES.find((p) => named(p, province))?.districts ?? [])];
}

/** The local levels of a district, named in Nepali or English. Unknown name: []. */
export function getLocalLevels(district) {
  for (const p of PROVINCES) {
    const d = p.districts.find((x) => named(x, district));
    if (d) return [...d.localLevels];
  }
  return [];
}

/** The province a district is in, or null. */
export function getProvinceOfDistrict(district) {
  return (
    PROVINCES.find((p) => p.districts.some((d) => named(d, district))) ?? null
  );
}

/**
 * Every local level with this full name, in Nepali or English. A list, because
 * some names are used in more than one district.
 */
export function findLocalLevels(name) {
  return LOCAL_LEVELS.filter((l) => named(l, name));
}

/** The one local level with this P-code, or null. */
export function getLocalLevelByPcode(pcode) {
  return LOCAL_LEVELS.find((l) => l.pcode === pcode) ?? null;
}

/** The district a citizenship number's district code stands for ("46", "४६" or 46), or null. */
export function getDistrictByCitizenshipCode(code) {
  // As a number, "01" is 1.
  const wanted = typeof code === "number" ? String(code).padStart(2, "0") : latinDigits(code);
  for (const p of PROVINCES) {
    const d = p.districts.find((x) => x.citizenshipCode === wanted);
    if (d) return d;
  }
  return null;
}

/**
 * Local levels for what a person types, best first: either script, misspelt, by an
 * old name, with or without the kind and the district. Suggestions, not an answer:
 * let the person choose.
 */
export const searchLocalLevels = /* @__PURE__ */ createSearch(LOCAL_LEVELS);
