// Puts the page, the data, the search and the fonts into one file, site/index.html,
// that opens with a double click and needs no network.
import { readFileSync, writeFileSync } from "node:fs";

const read = (path, as = "utf8") => readFileSync(new URL(path, import.meta.url), as);
const constant = (file, name) =>
  read(file).replace(/^\/\/.*\n/, "").replace("export default ", `const ${name} = `).replace(/\n\s*/g, " ");
const plain = (file) =>
  read(file).replace(/^import .*\n/gm, "").replace(/^export \{.*\n/gm, "").replace(/^export /gm, "");

const range = {
  devanagari: "U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF",
  latin: "U+0000-00FF,U+2013-2014,U+2018-201A,U+201C-201E,U+2026",
};
const fonts = [["Baloo", "Baloo2", 700], ["Mukta", "Mukta", 400], ["Mukta", "Mukta", 600]]
  .flatMap(([family, file, weight]) =>
    Object.entries(range).map(([part, codes]) =>
      `@font-face{font-family:${family};font-weight:${weight};font-display:swap;unicode-range:${codes};` +
      `src:url(data:font/woff2;base64,${read(`site/fonts/${file}-${weight}-${part}.woff2`, "base64")}) format("woff2")}`))
  // Only the letters of the search box's placeholder, cut from Kalam-Regular.ttf with
  // `pyftsubset --text="..." --layout-features="*" --flavor=woff`. Cut it again if the words change.
  .concat(`@font-face{font-family:Kalam;font-display:swap;src:url(data:font/woff;base64,${read("site/fonts/Kalam-400-placeholder.woff", "base64")}) format("woff")}`)
  .join("\n");

// In a function of its own, so that its names cannot meet the page's.
const library =
  "const { PROVINCES, LOCAL_LEVELS, FORMER_UNITS, whereIsNow, whatWasHere, wardIn, searchAll } = (() => {\n" +
  [constant("data.js", "PROVINCES"), constant("former-data.js", "DISTRICTS"), plain("search.js"), plain("index.js"), plain("former.js")].join("\n") +
  "\nreturn { PROVINCES, LOCAL_LEVELS, FORMER_UNITS, whereIsNow, whatWasHere, wardIn, searchAll: createSearch([...LOCAL_LEVELS, ...FORMER_UNITS]) };\n})();";

const parts = { "/*FONTS*/": fonts, "/*CODE*/": library, "/*POINTS*/": read("site/points.json").trim() };
let page = read("site/page.html");
for (const [mark, text] of Object.entries(parts)) {
  if (page.split(mark).length !== 2) throw new Error(`${mark} must be in site/page.html once`);
  page = page.replace(mark, () => text);
}
if (/^(import|export) /m.test(page)) throw new Error("an import or export was left in the page");
writeFileSync(new URL("site/index.html", import.meta.url), page);
console.log(`site/index.html, ${Math.round(Buffer.byteLength(page) / 1024)} KB`);
