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
