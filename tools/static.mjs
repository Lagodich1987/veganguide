// Готовые файлы, которых нет в сборке черновика, кладутся в корень сайта. node tools/static.mjs <папка сайта>
// Сейчас это только /favicon.ico: Google и браузеры запрашивают его по старой привычке и получали 404
// (иконка сайта у нас — favicon.svg, она остаётся главной). Код страниц не меняется.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = process.argv[2];
if (!DIR) throw new Error("укажи папку сайта");
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "static");
let n = 0;
for (const f of fs.readdirSync(SRC)) {
  const dst = path.join(DIR, f);
  if (fs.existsSync(dst) && !fs.readFileSync(dst).equals(fs.readFileSync(path.join(SRC, f))))
    throw new Error(f + " уже есть в сборке и отличается — проверь, какой оставить");
  fs.copyFileSync(path.join(SRC, f), dst);
  n++;
}
console.log("готовые файлы в корне:", n);

// /sitemap.txt — те же адреса, что в sitemap.xml, по одному в строке (формат, который Google тоже принимает).
// Делается из готовой sitemap.xml, поэтому всегда с ней совпадает. Согласовано с Лёшей 13.12.2026 как проверка:
// Google не забирает sitemap.xml, хотя файл корректен и Bing его читает.
const sm = fs.readFileSync(path.join(DIR, "sitemap.xml"), "utf8");
const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
if (urls.length < 200) throw new Error("в sitemap.xml подозрительно мало адресов: " + urls.length);
fs.writeFileSync(path.join(DIR, "sitemap.txt"), urls.join("\n") + "\n");
console.log("sitemap.txt: адресов", urls.length);
