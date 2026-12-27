export type LocalLevelKind =
  /** महानगरपालिका */
  | "metropolitan"
  /** उपमहानगरपालिका */
  | "sub_metropolitan"
  /** नगरपालिका */
  | "municipality"
  /** गाउँपालिका */
  | "rural_municipality";

export interface OldName {
  /** Without its kind: "महाकाली". */
  name: string;
  nameEn: string;
}

export interface LocalLevel {
  /** Nepali name with its kind: "पोखरा महानगरपालिका". */
  name: string;
  nameEn: string;
  kind: LocalLevelKind;
  /** How many wards it has, numbered from 1. */
  wards: number;
  /** Names it was known by before. Absent when there is none. */
  oldNames?: OldName[];
  /** The place's P-code, the code humanitarian and map data use. See the README. */
  pcode: string;
}

export interface District {
  name: string;
  nameEn: string;
  pcode: string;
  /** The district code of a citizenship number (नागरिकता नं.), two digits: "46". */
  citizenshipCode: string;
  localLevels: LocalLevel[];
}

export interface Province {
  name: string;
  nameEn: string;
  pcode: string;
  districts: District[];
}

export interface LocalLevelWithPlace extends LocalLevel {
  district: string;
  districtEn: string;
  districtPcode: string;
  districtCitizenshipCode: string;
  province: string;
  provinceEn: string;
  provincePcode: string;
}

export const PROVINCES: Province[];
/** Every local level in one flat list, each with its district and province. */
export const LOCAL_LEVELS: LocalLevelWithPlace[];
/** The districts of a province, named in Nepali or English. Unknown name: []. A new list each time. */
export function getDistricts(province: string): District[];
/** The local levels of a district, named in Nepali or English. Unknown name: []. A new list each time. */
export function getLocalLevels(district: string): LocalLevel[];
/** The province a district is in, or null. */
export function getProvinceOfDistrict(district: string): Province | null;
/** Every local level with this full name. Some names are used in more than one district. */
export function findLocalLevels(name: string): LocalLevelWithPlace[];
/** The one local level with this P-code, or null. */
export function getLocalLevelByPcode(pcode: string): LocalLevelWithPlace | null;
/** The district a citizenship number's district code stands for ("46", "४६" or 46), or null. */
export function getDistrictByCitizenshipCode(code: string | number): District | null;

export interface SearchResult extends LocalLevelWithPlace {
  /** What the text was found in. "district": the text was a district's name, or near it. */
  matched: "name" | "oldName" | "district";
  /** The old name it was found by, when `matched` is "oldName". */
  matchedOldName?: string;
}
/**
 * Local levels for what a person types, best first: either script, misspelt, by an
 * old name, with or without the kind and the district. Suggestions, not an answer:
 * let the person choose. `limit` is 10 unless given.
 */
export function searchLocalLevels(text: string, options?: { limit?: number }): SearchResult[];
