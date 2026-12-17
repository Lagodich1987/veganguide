// Маленький общий скрипт сайта /site.js и подключение счётчика. node tools/client.mjs <папка сайта>
// В /site.js две вещи, обе нужны потому, что сайт переходит между страницами без перезагрузки (событие vg:nav):
//   1) свои заголовки для поиска (tools/seo-overrides.json) остаются на месте после работы скрипта сайта;
//   2) счётчик GoatCounter (без cookies, баннер не нужен) считает каждый новый адрес, по одному разу подряд.
// Раньше это были два файла, /seo.js и /stats.js; их теги со страниц убираются. Вид страниц не меняется.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const DIR = process.argv[2];
if (!DIR) throw new Error("укажи папку сайта");
const here = path.dirname(fileURLToPath(import.meta.url));
const CODE = "veganguide"; // статистика: https://veganguide.goatcounter.com
const ENDPOINT = `https://${CODE}.goatcounter.com/count`;
const MAP = JSON.parse(fs.readFileSync(path.join(here, "seo-overrides.json"), "utf8"));
const titles = Object.fromEntries(Object.entries(MAP).map(([p, o]) => [p, o.title]));

const js =
  `(function(){var T=${JSON.stringify(titles)};` +
  `function title(){var t=T[location.pathname];if(!t)return;document.title=t;var o=document.querySelector('meta[property="og:title"]');if(o)o.setAttribute("content",t)}` +
  `var last=null;function count(){var g=window.goatcounter;if(!g||!g.count)return;var p=location.pathname;if(p===last)return;last=p;g.count({path:p})}` +
  `function nav(){title();count()}` +
  `window.addEventListener("vg:nav",nav);window.addEventListener("load",count);title();` +
  `var t=setInterval(function(){if(window.goatcounter&&window.goatcounter.count){clearInterval(t);count()}},300);setTimeout(function(){clearInterval(t)},15000)})();\n`;
fs.writeFileSync(path.join(DIR, "site.js"), js);
for (const old of ["seo.js", "stats.js"]) fs.rmSync(path.join(DIR, old), { force: true });
const ver = crypto.createHash("sha256").update(js).digest("hex").slice(0, 8);

const tags =
  `<script data-goatcounter="${ENDPOINT}" data-goatcounter-settings='{"no_onload":true}' async src="//gc.zgo.at/count.js"></script>\n` +
  `<script src="/site.js?v=${ver}"></script>\n`;
const anchor = /(<script src="\/app\.js\?v=[0-9a-f]+"><\/script>\n)/;
const strip = (h) =>
  h
    .replace(/<script data-goatcounter="[^"]*"[^>]*><\/script>\n/g, "")
    .replace(/<script src="\/(?:site|seo|stats)\.js\?v=[0-9a-f]+"><\/script>\n/g, "");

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
if (n < 200) throw new Error("скрипт сайта встал только на " + n + " страниц — что-то не так с разметкой");
console.log("site.js и счётчик GoatCounter (" + CODE + "): страниц", n);
