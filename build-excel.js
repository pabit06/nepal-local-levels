// Writes the two lists as Excel files, for people who do not write code:
// excel/local-levels.xlsx (the 753 of today) and excel/former-wards.xlsx (each former ward).
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { pathToFileURL } from "node:url";
import { LOCAL_LEVELS } from "./index.js";
import { FORMER_UNITS, whereIsNow } from "./former.js";

const AUTHOR = "Prem Bhandari", HOME = "https://prembhandari.com";
// The day shown in the files' properties. Move CHANGED when a list changes; the clock is not
// used, so that the same lists always give the same files.
const MADE = "2026-12-27T00:00:00Z", CHANGED = "2026-12-27T00:00:00Z";

const KIND = {
  metropolitan: ["महानगरपालिका", "Metropolitan City"],
  sub_metropolitan: ["उपमहानगरपालिका", "Sub-Metropolitan City"],
  municipality: ["नगरपालिका", "Municipality"],
  rural_municipality: ["गाउँपालिका", "Rural Municipality"],
};
const NOTE = {
  divided: "यो वडा टुक्रियो, त्यसैले एकभन्दा बढी ठाउँमा छ",
  unsettled: "६ हो कि ७, दुई राजपत्र मिल्दैनन्",
  ward: "अहिलेको कुन वडा हो, राजपत्रमा लेखिएको छैन",
  lost: "कहाँ गयो, राजपत्रमा लेखिएको छैन",
};

// These two were not divided: two notices of the gazette differ. See DATA.md.
const unsettled = (u, ward) => u.district === "धनुषा" && u.name === "लक्ष्मीपुर बगेवा" && ward >= 8;

// Each list: [heading, column width] and then its rows. A number stays a number; a code is text.
export const localLevels = () => ({
  sheet: "पालिका",
  title: "नेपालका ७५३ पालिका (Local Levels of Nepal)",
  subject: "प्रदेश, जिल्ला, पालिका र वडा संख्या",
  keywords: "नेपाल, पालिका, गाउँपालिका, नगरपालिका, जिल्ला, प्रदेश, वडा, Nepal, local levels, municipality, district, province, ward",
  comments: "नेपालका ७ प्रदेश, ७७ जिल्ला र ७५३ पालिकाको सूची, नेपाली र English मा। स्रोत: निर्वाचन आयोग, गृह मन्त्रालय र नापी विभाग। पूरा स्रोत दोस्रो पानामा छ।",
  columns: [
    ["क्र.सं.", 10], ["प्रदेश", 20], ["जिल्ला", 30], ["पालिका", 38], ["प्रकार", 18], ["वडा संख्या", 15], ["पहिलेको नाम", 24],
    ["Province", 24], ["District", 20], ["Local level", 44], ["Type", 23], ["नागरिकतामा जिल्ला नम्बर", 29], ["नक्साको code (P-code)", 27],
  ],
  rows: LOCAL_LEVELS.map((l, i) => [
    i + 1, l.province, l.district, l.name, KIND[l.kind][0], l.wards, (l.oldNames ?? []).map((o) => o.name).join(", "),
    l.provinceEn, l.districtEn, l.nameEn, KIND[l.kind][1], l.districtCitizenshipCode, l.pcode,
  ]),
  about: [
    ["नेपालका ७५३ पालिका"],
    ["हरेक लाइनमा एउटा पालिका छ। माथिको तीर थिचेर प्रदेश वा जिल्ला छान्न सकिन्छ।"],
    ["वडा संख्या भनेको कति वडा छन्। वडा १ बाट सुरु हुन्छ।"],
    ["नागरिकतामा जिल्ला नम्बर भनेको नागरिकता नम्बरको पहिलो भाग हो। P-code भित्रको जिल्ला नम्बर अर्कै हो, नमिसाउनुहोस्।"],
    ["स्रोत: निर्वाचन आयोग, स्थानीय चुनाव २०७९ (पालिका र वडा)। गृह मन्त्रालय (नागरिकताको जिल्ला नम्बर)।"],
    ["P-code: Nepal, Subnational Administrative Boundaries, Survey Department of Nepal and UN Resident Coordinator's Office, CC BY 3.0 IGO. https://data.humdata.org/dataset/cod-ab-npl"],
  ],
});

export const formerWards = () => ({
  sheet: "पुराना वडा",
  title: "पहिलेका गा.वि.स. र नगरपालिकाका वडा अहिले कहाँ (Former Wards of Nepal)",
  subject: "पहिलेको वडा र त्यसको अहिलेको पालिका र वडा",
  keywords: "नेपाल, गा.वि.स., पुरानो वडा, पालिका, वडा, राजपत्र, Nepal, VDC, former wards, local levels, municipality",
  comments: "पहिलेका ३,९१५ गा.वि.स. र २१७ नगरपालिकाका वडा अहिले कुन पालिकाको कुन वडामा पर्छन्। स्रोत: नेपाल राजपत्र र सङ्घीय मामिला मन्त्रालय। पूरा स्रोत दोस्रो पानामा छ।",
  columns: [
    ["पहिलेको जिल्ला", 18], ["पहिलेको नाम", 26], ["प्रकार", 13], ["पहिलेको वडा", 17],
    ["अहिलेको पालिका", 38], ["अहिलेको वडा", 17], ["अहिलेको जिल्ला", 30], ["अहिलेको प्रदेश", 20],
    ["२०७१/७२ मा मिसिएको नगरपालिका", 36], ["कैफियत", 46], ["नक्साको code (P-code)", 27],
  ],
  rows: FORMER_UNITS.flatMap((u) =>
    Array.from({ length: u.wards }, (_, i) => i + 1).flatMap((ward) => {
      const before = [u.district, u.name, u.kind === "village" ? "गा.वि.स." : "नगरपालिका", ward];
      const now = whereIsNow(u, ward);
      if (!now.length) return [[...before, "", "", "", "", u.joined ?? "", NOTE.lost, ""]];
      return now.map((l) => [
        ...before, l.name, l.ward ?? "", l.district, l.province, u.joined ?? "",
        l.ward === null ? NOTE.ward : unsettled(u, ward) ? NOTE.unsettled : now.length > 1 ? NOTE.divided : "", l.pcode,
      ]);
    }),
  ),
  about: [
    ["पहिलेको गा.वि.स. र नगरपालिकाको वडा अहिले कहाँ पर्छ"],
    ["हरेक लाइनमा पहिलेको एउटा वडा छ। माथिको तीर थिचेर जिल्ला र नाम छान्नुहोस्, अनि वडा हेर्नुहोस्।"],
    ["एउटै नामका गा.वि.स. धेरै जिल्लामा छन्, त्यसैले पहिले जिल्ला छान्नुहोस्।"],
    ["जिल्ला त्यतिबेलाकै हो: रुकुम र नवलपरासी त्यतिबेला एउटै जिल्ला थिए।"],
    ["केही वडा टुक्रिएका छन्, तिनका दुई लाइन छन्। कैफियत हेर्नुहोस्।"],
    ["२०७१ र २०७२ मा नगरपालिकामा मिसिएका ७५८ गा.वि.स. पनि छन्। ती गाउँको ठाउँ त्यो नगरपालिकाका लाइनमा पनि पर्छ।"],
    ["गा.वि.स. ३,९१५ र नगरपालिका २१७ छन्। नगरपालिका २०७३ फागुन २६ को अवस्थाका हुन्।"],
    ["स्रोत: नेपाल राजपत्र (२०७१ वैशाख २५, २०७१ पुस २८, २०७२ पुस २१, २०७३ फागुन २७ र २०७४ वैशाखदेखि भदौ) र सङ्घीय मामिला मन्त्रालयको २०७२ कात्तिकको पुस्तिका।"],
    ["P-code: Nepal, Subnational Administrative Boundaries, Survey Department of Nepal and UN Resident Coordinator's Office, CC BY 3.0 IGO. https://data.humdata.org/dataset/cod-ab-npl"],
  ],
});
const EVERY = [["यो सरकारी प्रकाशन होइन। कर, कानुनी कागज वा चुनावको काममा सरकारको अहिलेको सूची पनि हेर्नुहोस्।"], [`nepal-local-levels, MIT licence, © 2026 ${AUTHOR}`], [HOME]];

/* ---------- an .xlsx file is a zip of XML files ---------- */
const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const letter = (i) => String.fromCharCode(65 + i);
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACK = "http://schemas.openxmlformats.org/package/2006";
const TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";

export function workbook({ sheet, title, subject, keywords, comments, columns, rows, about }) {
  const texts = new Map();
  const cell = (value, at, style) => {
    if (value === "") return "";
    if (typeof value === "number") return `<c r="${at}" s="${style}"><v>${value}</v></c>`;
    if (!texts.has(value)) texts.set(value, texts.size);
    return `<c r="${at}" s="${style}" t="s"><v>${texts.get(value)}</v></c>`;
  };
  const line = (values, n, style, more = "") =>
    `<row r="${n}"${more}>${values.map((v, i) => cell(v, `${letter(i)}${n}`, style)).join("")}</row>`;
  const all = `A1:${letter(columns.length - 1)}${rows.length + 1}`;
  const list = `${HEAD}<worksheet ${MAIN}><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="${all}"/>` +
    '<sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>' +
    `<sheetFormatPr defaultRowHeight="18" customHeight="1"/><cols>${columns.map(([, w], i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` +
    `<sheetData>${line(columns.map(([h]) => h), 1, 1, ' ht="26" customHeight="1"')}${rows.map((r, i) => line(r, i + 2, 0)).join("")}</sheetData>` +
    `<autoFilter ref="${all}"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>` +
    '<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>' +
    // A code such as 01 is text on purpose; without this Excel puts a warning on each.
    `<ignoredErrors><ignoredError sqref="${all}" numberStoredAsText="1"/></ignoredErrors></worksheet>`;
  const said = [...about, ...EVERY]; // the last one is the link
  const notes = `${HEAD}<worksheet ${MAIN} xmlns:r="${REL}"><cols><col min="1" max="1" width="85" customWidth="1"/></cols><sheetData>` +
    `${said.map((r, i) => line(r, i + 1, i === 0 ? 3 : i === said.length - 1 ? 4 : 2)).join("")}</sheetData><hyperlinks><hyperlink ref="A${said.length}" r:id="rId1"/></hyperlinks></worksheet>`;
  const name = xml(`'${sheet}'`);
  const strings = `${HEAD}<sst ${MAIN} uniqueCount="${texts.size}">${[...texts.keys()].map((t) => `<si><t xml:space="preserve">${xml(t)}</t></si>`).join("")}</sst>`;
  return zip({
    "[Content_Types].xml": `${HEAD}<Types xmlns="${PACK}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>` +
      `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${TYPE}.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="${TYPE}.worksheet+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="${TYPE}.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="${TYPE}.sharedStrings+xml"/></Types>`,
    "_rels/.rels": `${HEAD}<Relationships xmlns="${PACK}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="${PACK}/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="${REL}/extended-properties" Target="docProps/app.xml"/></Relationships>`,
    // What File > Info (Properties) shows.
    "docProps/core.xml": `${HEAD}<cp:coreProperties xmlns:cp="${PACK}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">` +
      `<dc:title>${xml(title)}</dc:title><dc:subject>${xml(subject)}</dc:subject><dc:creator>${AUTHOR}</dc:creator><cp:keywords>${xml(keywords)}</cp:keywords>` +
      `<dc:description>${xml(`${comments} © 2026 ${AUTHOR}, ${HOME}, MIT licence.`)}</dc:description><cp:lastModifiedBy>${AUTHOR}</cp:lastModifiedBy>` +
      `<dcterms:created xsi:type="dcterms:W3CDTF">${MADE}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${CHANGED}</dcterms:modified><cp:category>नेपालको ठेगाना</cp:category></cp:coreProperties>`,
    "docProps/app.xml": `${HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>nepal-local-levels</Application></Properties>`,
    "xl/workbook.xml": `${HEAD}<workbook ${MAIN} xmlns:r="${REL}"><sheets><sheet name="${xml(sheet)}" sheetId="1" r:id="rId1"/><sheet name="यो फाइलबारे" sheetId="2" r:id="rId2"/></sheets>` +
      `<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">${name}!${all.replace(/([A-Z]+)(\d+)/g, "$$$1$$$2")}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">${name}!$1:$1</definedName></definedNames></workbook>`,
    "xl/_rels/workbook.xml.rels": `${HEAD}<Relationships xmlns="${PACK}/relationships">` +
      ["worksheets/sheet1.xml worksheet", "worksheets/sheet2.xml worksheet", "styles.xml styles", "sharedStrings.xml sharedStrings"].map((t, i) => { const [target, type] = t.split(" "); return `<Relationship Id="rId${i + 1}" Type="${REL}/${type}" Target="${target}"/>`; }).join("") + "</Relationships>",
    // Styles: 0 a cell, 1 the heading, 2 a note, 3 the title of the notes, 4 a link.
    "xl/styles.xml": `${HEAD}<styleSheet ${MAIN}><fonts count="4"><font><sz val="11"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="14"/><name val="Arial"/><family val="2"/></font><font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Arial"/><family val="2"/></font></fonts>` +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF12264A"/><bgColor indexed="64"/></patternFill></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
    "xl/worksheets/sheet1.xml": list,
    "xl/worksheets/sheet2.xml": notes,
    "xl/worksheets/_rels/sheet2.xml.rels": `${HEAD}<Relationships xmlns="${PACK}/relationships"><Relationship Id="rId1" Type="${REL}/hyperlink" Target="${HOME}" TargetMode="External"/></Relationships>`,
    "xl/sharedStrings.xml": strings,
  });
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc32 = (bytes) => { let c = -1; for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
/** Dated 1980-01-01 always, so that the same data gives the same file. */
function zip(files) {
  const parts = [], index = [];
  let at = 0;
  for (const [path, text] of Object.entries(files)) {
    const raw = Buffer.from(text), packed = deflateRawSync(raw, { level: 9 }), name = Buffer.from(path);
    const facts = Buffer.alloc(26);
    facts.writeUInt16LE(20, 0); // needs version 2.0
    facts.writeUInt16LE(8, 4); // deflate
    facts.writeUInt16LE(33, 8); // 1980-01-01
    facts.writeUInt32LE(crc32(raw), 10);
    facts.writeUInt32LE(packed.length, 14);
    facts.writeUInt32LE(raw.length, 18);
    facts.writeUInt16LE(name.length, 22);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(at, 10);
    index.push(Buffer.from("PK\x01\x02\x14\x00", "latin1"), facts, tail, name);
    const entry = Buffer.concat([Buffer.from("PK\x03\x04", "latin1"), facts, name, packed]);
    parts.push(entry);
    at += entry.length;
  }
  const directory = Buffer.concat(index), count = Object.keys(files).length, end = Buffer.alloc(22);
  end.write("PK\x05\x06", "latin1");
  end.writeUInt16LE(count, 8);
  end.writeUInt16LE(count, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, directory, end]);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  mkdirSync(new URL("excel/", import.meta.url), { recursive: true });
  for (const [file, list] of [["local-levels", localLevels()], ["former-wards", formerWards()]]) {
    const bytes = workbook(list);
    writeFileSync(new URL(`excel/${file}.xlsx`, import.meta.url), bytes);
    console.log(`excel/${file}.xlsx, ${list.rows.length} rows, ${Math.round(bytes.length / 1024)} KB`);
  }
}
