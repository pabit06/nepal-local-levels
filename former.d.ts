import type { LocalLevelWithPlace } from "./index.js";

export interface FormerPart {
  /** The local level these wards are in today. */
  pcode: string;
  /** Its ward today; null when it is not known. */
  ward: number | null;
  /** The former wards, or parts of them, that are in it. */
  oldWards: number[];
}

export interface FormerUnit {
  /** Without its kind: "थुम्की". */
  name: string;
  /** "village" is a village development committee (गा.वि.स.). */
  kind: "village" | "municipality";
  /** The district as it was then: नवलपरासी and रुकुम were not yet divided. */
  district: string;
  districtEn: string;
  /** How many wards it had, numbered from 1. */
  wards: number;
  oldNames?: { name: string }[];
  /** The municipality of 2073 that this village committee had joined in 2071 or 2072. */
  joined?: string;
  parts: FormerPart[];
}

/** Every former village committee and municipality, with where its wards are now. */
export const FORMER_UNITS: FormerUnit[];

/**
 * Where a former ward is today: the local level, with `ward` its ward. A list, because
 * one former ward may have been divided; [] when the ward is not in the gazette's list. `ward` is
 * null when only the local level is known, not the ward; then more than one local level
 * in the list means that it is in one of them, and which one is not known.
 * No unit, as when a search found nothing: [].
 */
export function whereIsNow(
  unit: FormerUnit | null | undefined,
  /** 7, "7" or "७". No ward, as `wardIn` may give: []. */
  oldWard: number | string | null | undefined,
): (LocalLevelWithPlace & { ward: number | null })[];

/**
 * What was at one of today's wards until 2073-11-26: the former units, each with `oldWards`,
 * its wards that are in it now. A list, because most wards were made of several; [] when the
 * local level has no such ward. A village committee that had already joined a municipality is
 * not named here; the municipality is. No local level: [].
 */
export function whatWasHere(
  /** From `searchLocalLevels`, `getLocalLevelByPcode` or any list: only its P-code is read. */
  localLevel: { pcode: string } | null | undefined,
  /** 2, "2" or "२". No ward, as `wardIn` may give: []. */
  ward: number | string | null | undefined,
): (FormerUnit & { oldWards: number[] })[];

export interface FormerSearchResult extends FormerUnit {
  /** What the text was found in. "district": the text was a district's name, or near it. */
  matched: "name" | "oldName" | "district";
  matchedOldName?: string;
}
/**
 * Former village committees and municipalities for what a person types, best first:
 * either script, misspelt, with or without the kind and the district. Suggestions, not
 * an answer: let the person choose. `limit` is 10 unless given.
 */
export function searchFormerUnits(text: string, options?: { limit?: number }): FormerSearchResult[];

/**
 * The ward number in what a person typed: 7 in "थुम्की ७" and in "Thumki VDC, ward no. 7";
 * null when there is none, or when it is not clear which number it is. Give the place's
 * `name` too, so that the number in a name like जोगिनिया १ is not taken for a ward.
 */
export function wardIn(text: string, name?: string): number | null;
