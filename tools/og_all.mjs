// Перерисовывает все картинки превью сайта текущим шаблоном og.mjs: node og_all.mjs <папка сайта>
// Имя картинки og/<глава>-<тема>.jpg соответствует странице /<глава>/<тема>/, надписи берутся из её HTML.
import fs from "node:fs"; import path from "node:path";
import { renderOg } from "./og.mjs";
const OUT = process.argv[2];
const un = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const items = [], miss = [];
for (const f of fs.readdirSync(path.join(OUT, "og")).filter((f) => f.endsWith(".jpg")).sort()) {
  const slug = f.slice(0, -4), k = slug.indexOf("-");
  const p = k < 0 ? `/${slug}/` : `/${slug.slice(0, k)}/${slug.slice(k + 1)}/`;
  const file = path.join(OUT, p, "index.html");
  if (!fs.existsSync(file)) { miss.push(f); continue; }
  const h = fs.readFileSync(file, "utf8");
  const eb = (h.match(/id="bbch">([^<]*)</) || [])[1], t = (h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
  if (!eb || !t) { miss.push(f); continue; }
  items.push({ out: path.join(OUT, "og", f), eyebrow: un(eb), title: un(t.replace(/<[^>]+>/g, "")).trim() });
}
// обложка (og2.png в корне)
items.push({ out: path.join(OUT, "og2.png"), eyebrow: "Бесплатно · на русском", title: "Гайд по веганскому питанию и жизни", lead: "Для тех, кто хочет жить без насилия над животными и начать с тарелки." });
await renderOg(items);
console.log("перерисовано:", items.length, miss.length ? "| без страницы: " + miss.join(", ") : "");
