// Свои заголовки и описания для поиска у отдельных страниц. node tools/overrides.mjs <папка сайта>
// Список — в tools/seo-overrides.json: адрес → title и description.
// Меняет только <head> этих страниц (title, og:title, description, og:description). Текст и вид страниц не меняются.
// Тот же title после работы скрипта сайта держит /site.js (его делает client.mjs из этого же списка).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = process.argv[2];
if (!DIR) throw new Error("укажи папку сайта");
const here = path.dirname(fileURLToPath(import.meta.url));
const MAP = JSON.parse(fs.readFileSync(path.join(here, "seo-overrides.json"), "utf8"));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
function set(h, re, val, file) {
  if (!re.test(h)) throw new Error(file + ": нет тега " + re);
  return h.replace(re, (_, a, b) => a + val + b);
}

// 1. head у страниц из списка
for (const [p, o] of Object.entries(MAP)) {
  if (!o.title || !o.description) throw new Error(p + ": нужны title и description");
  const f = path.join(DIR, p, "index.html");
  if (!fs.existsSync(f)) throw new Error("нет страницы " + p);
  let h = fs.readFileSync(f, "utf8");
  if (!h.includes(`<link rel="canonical" href="https://veganguide.help${p}">`)) throw new Error(p + ": canonical не на себя");
  h = set(h, /(<title>)[^<]*(<\/title>)/, esc(o.title), f);
  h = set(h, /(<meta property="og:title" content=")[^"]*(">)/, esc(o.title), f);
  h = set(h, /(<meta name="description" content=")[^"]*(">)/, esc(o.description), f);
  h = set(h, /(<meta property="og:description" content=")[^"]*(">)/, esc(o.description), f);
  fs.writeFileSync(f, h);
}

console.log("свои заголовки:", Object.keys(MAP).length);
