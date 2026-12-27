// data.js is data.json as a module, and former-data.js is former.json, so that no JSON
// import is needed in a browser.
import { readFileSync, writeFileSync } from "node:fs";

for (const [from, to] of [["data.json", "data.js"], ["former.json", "former-data.js"]]) {
  const json = readFileSync(new URL(from, import.meta.url), "utf8");
  JSON.parse(json);
  writeFileSync(
    new URL(to, import.meta.url),
    `// Generated from ${from} by \`npm run build\`. Edit ${from}, not this file.\n` +
      `export default ${json.trimEnd()};\n`,
  );
}
