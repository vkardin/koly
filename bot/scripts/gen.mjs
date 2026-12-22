// The texts and icons of the Android app are the source for the mini app and the bot too:
// this turns the Android resources into small JSON files, so a wording is changed in one place.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const res = join(root, "../android/core/ui/src/main/res");
const clean = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/%(\d)\$[sd]/g, "{$1}").replace(/%[sd]/g, "{1}").replace(/%%/g, "%")
  .replace(/\\n/g, "\n").replace(/\\(['"@?])/g, "$1")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

function read(dir) {
  const xml = readFileSync(join(res, dir, "strings.xml"), "utf8");
  const out = {};
  for (const m of xml.matchAll(/<string name="([^"]+)"[^>]*>([\s\S]*?)<\/string>/g)) out[m[1]] = clean(m[2]);
  for (const m of xml.matchAll(/<plurals name="([^"]+)">([\s\S]*?)<\/plurals>/g)) {
    for (const i of m[2].matchAll(/<item quantity="([^"]+)">([\s\S]*?)<\/item>/g)) out[`${m[1]}.${i[1]}`] = clean(i[2]);
  }
  return out;
}

const uk = read("values");
const strings = { uk, en: { ...uk, ...read("values-en") }, ru: { ...uk, ...read("values-ru") } };
writeFileSync(join(root, "src/shared/strings.gen.json"), JSON.stringify(strings));

const icons = {};
for (const f of readdirSync(join(res, "drawable")).filter((n) => n.startsWith("ic_") && n.endsWith(".xml"))) {
  const xml = readFileSync(join(res, "drawable", f), "utf8");
  icons[f.slice(3, -4)] = [...xml.matchAll(/android:pathData="([^"]+)"/g)].map((m) => m[1]);
}
writeFileSync(join(root, "src/shared/icons.gen.json"), JSON.stringify(icons));
