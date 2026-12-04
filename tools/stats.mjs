// Счётчик посещаемости GoatCounter (без cookies, баннер не нужен). node tools/stats.mjs <папка сайта>
// Сайт переходит между страницами без перезагрузки (событие vg:nav), поэтому стандартный подсчёт при загрузке
// выключен (no_onload), а /stats.js считает каждый новый адрес сам — по одному разу на адрес подряд.
// Вид страниц не меняется: добавляются только два <script> в конце head-блока скриптов.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DIR = process.argv[2];
if (!DIR) throw new Error("укажи папку сайта");
const CODE = "veganguide"; // адрес статистики: https://veganguide.goatcounter.com
const ENDPOINT = `https://${CODE}.goatcounter.com/count`;

const js = `(function(){var last=null;function c(){var g=window.goatcounter;if(!g||!g.count)return;var p=location.pathname;if(p===last)return;last=p;g.count({path:p})}window.addEventListener("vg:nav",c);window.addEventListener("load",c);var t=setInterval(function(){if(window.goatcounter&&window.goatcounter.count){clearInterval(t);c()}},300);setTimeout(function(){clearInterval(t)},15000)})();\n`;
fs.writeFileSync(path.join(DIR, "stats.js"), js);
const ver = crypto.createHash("sha1").update(js).digest("hex").slice(0, 8);

const tags =
  `<script data-goatcounter="${ENDPOINT}" data-goatcounter-settings='{"no_onload":true}' async src="//gc.zgo.at/count.js"></script>\n` +
  `<script src="/stats.js?v=${ver}"></script>\n`;
const anchor = /(<script src="\/app\.js\?v=[0-9a-f]+"><\/script>\n)/;
const strip = (h) => h.replace(/<script data-goatcounter="[^"]*"[^>]*><\/script>\n/g, "").replace(/<script src="\/stats\.js\?v=[0-9a-f]+"><\/script>\n/g, "");

let n = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".html")) {
      const h = strip(fs.readFileSync(p, "utf8"));
      if (!anchor.test(h)) continue;
      fs.writeFileSync(p, h.replace(anchor, `$1${tags}`));
      n++;
    }
  }
})(DIR);
if (n < 200) throw new Error("счётчик встал только на " + n + " страниц — что-то не так с разметкой");
console.log("счётчик GoatCounter (" + CODE + "): страниц", n);
