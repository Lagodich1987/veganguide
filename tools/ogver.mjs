// Метка версии у картинок превью: node ogver.mjs <папка сайта>
// og:image и twitter:image получают ?v=<первые 8 знаков sha256 файла>. Соцсети (Threads, Telegram, Facebook)
// кэшируют превью по адресу, поэтому новая картинка с тем же именем иначе не показывается.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const DIR = process.argv[2], ORIGIN = "https://veganguide.help";
const ver = {};
const v = (u) => {
  if (!(u in ver)) { const f = path.join(DIR, u.replace(ORIGIN, "")); ver[u] = fs.existsSync(f) ? crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 8) : null; }
  return ver[u];
};
let n = 0, miss = new Set();
function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) { walk(p); continue; }
    if (!f.endsWith(".html")) continue;
    const h = fs.readFileSync(p, "utf8");
    const out = h.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")(https:\/\/veganguide\.help\/[^"?]+)(")/g, (m, a, u, b) => { const x = v(u); if (!x) { miss.add(u); return m; } return a + u + "?v=" + x + b; });
    if (out !== h) { fs.writeFileSync(p, out); n++; }
  }
}
walk(DIR);
console.log("метка версии превью: страниц", n, miss.size ? "| нет файла: " + [...miss].join(" ") : "");
