// Шрифты с самого сайта вместо Google Fonts. node tools/fonts.mjs <папка сайта>
// Скачивает с npm шрифты Fontsource (те же файлы, что раздаёт Google Fonts) строго заданных версий
// с проверкой контрольной суммы, кладёт нужные .woff2 в /fonts/ и меняет в <head> каждой страницы
// ссылку на Google Fonts на свой /fonts/fonts.css. Набор начертаний тот же, что запрашивался у Google:
// Rubik 500, 700, 800; Golos Text 400–700; Oswald 500 и 700; IBM Plex Mono 400 и 600 (дизайн «Тарелка», с 13.12.2026).
// Каждое начертание — отдельное правило с одним весом, как у Google, чтобы вид страниц не изменился.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

const DIR = process.argv[2];
if (!DIR) throw new Error("укажи папку сайта");
const GOOGLE = /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\n<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]*">\n/;

const PKGS = [
  { tgz: "https://registry.npmjs.org/@fontsource/rubik/-/rubik-5.3.1.tgz", sha512: "QU6umDA1tqXYF9ryLhGa7VzA2BIV6fsALfEICmj4B89N+x4cT9utW07gm1JE0raPl3FqPfbnrXoLUGEKNaiksA==" },
  { tgz: "https://registry.npmjs.org/@fontsource/golos-text/-/golos-text-5.3.1.tgz", sha512: "/t2EtyLC18NR4LiE2r1vbUbcnJyVVovmIkiNZsc1e8xon1BR76xmHLzGiiclP8EP31Vfw2kfyEUpdtuFPvn7Vg==" },
  { tgz: "https://registry.npmjs.org/@fontsource/oswald/-/oswald-5.3.1.tgz", sha512: "O361rZh0GFNCui7R9o8i2meojQS0u5INNqZdSk5hQ0lRRmoz5Ua4Q8qu2Bl2F97R7rz7oupTsQPeUW4rEwFPSw==" },
  { tgz: "https://registry.npmjs.org/@fontsource/ibm-plex-mono/-/ibm-plex-mono-5.3.2.tgz", sha512: "FTiS2Eikv25AeMo5qslJhEAV4VWzREQE37VzgXCd3ekccNCGaegEhJdj+rPTvAIxNbshImF1GzOcLFQR9d6T/w==" },
];
// откуда брать правила и какие веса из них сделать
const FACES = [
  ...[500, 700, 800].map((w) => ({ pkg: 0, css: w + ".css", family: "Rubik", weights: [w] })),
  ...[400, 500, 600, 700].map((w) => ({ pkg: 1, css: w + ".css", family: "Golos Text", weights: [w] })),
  ...[500, 700].map((w) => ({ pkg: 2, css: w + ".css", family: "Oswald", weights: [w] })),
  ...[400, 600].map((w) => ({ pkg: 3, css: w + ".css", family: "IBM Plex Mono", weights: [w] })),
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fonts-"));
const dirs = [];
for (const [i, p] of PKGS.entries()) {
  const r = await fetch(p.tgz);
  if (!r.ok) throw new Error("не скачался " + p.tgz + ": " + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  if (crypto.createHash("sha512").update(buf).digest("base64") !== p.sha512) throw new Error("контрольная сумма не совпала: " + p.tgz);
  const d = path.join(tmp, String(i));
  fs.mkdirSync(d);
  fs.writeFileSync(path.join(d, "p.tgz"), buf);
  execFileSync("tar", ["-xzf", "p.tgz"], { cwd: d });
  dirs.push(path.join(d, "package"));
}

const out = path.join(DIR, "fonts");
fs.mkdirSync(out, { recursive: true });
let css = "", files = new Set();
for (const f of FACES) {
  const src = fs.readFileSync(path.join(dirs[f.pkg], f.css), "utf8");
  const blocks = [...src.matchAll(/@font-face\s*\{([\s\S]*?)\}/g)].map((m) => m[1]);
  if (!blocks.length) throw new Error("нет правил в " + f.css);
  for (const b of blocks) {
    const style = (b.match(/font-style:\s*(\w+)/) || [])[1];
    const woff2 = (b.match(/url\(\.\/files\/([^)]+\.woff2)\)/) || [])[1];
    const range = (b.match(/unicode-range:\s*([^;]+);/) || [])[1];
    if (!style || !woff2 || !range) throw new Error("непонятное правило в " + f.css);
    const fmt = /woff2-variations/.test(b) ? "woff2-variations" : "woff2";
    files.add(path.join(dirs[f.pkg], "files", woff2));
    for (const w of f.weights)
      css += `@font-face{font-family:'${f.family}';font-style:${style};font-weight:${w};font-display:swap;src:url(/fonts/${woff2}) format('${fmt}');unicode-range:${range}}\n`;
  }
}
for (const f of files) fs.copyFileSync(f, path.join(out, path.basename(f)));
fs.writeFileSync(path.join(out, "fonts.css"), css);
const ver = crypto.createHash("sha256").update(css).digest("hex").slice(0, 8);
const tag = `<link rel="stylesheet" href="/fonts/fonts.css?v=${ver}">\n`;

function walk(d) {
  let r = [];
  for (const f of fs.readdirSync(d)) {
    const s = path.join(d, f);
    if (fs.statSync(s).isDirectory()) { if (f !== "og" && f !== "fonts") r = r.concat(walk(s)); }
    else if (f.endsWith(".html")) r.push(s);
  }
  return r;
}
let n = 0;
for (const f of walk(DIR)) {
  const h = fs.readFileSync(f, "utf8");
  if (!GOOGLE.test(h)) { if (/fonts\.googleapis\.com/.test(h)) throw new Error("ссылка на Google Fonts в неожиданном виде: " + f); continue; }
  fs.writeFileSync(f, h.replace(GOOGLE, tag));
  n++;
}
if (!n) throw new Error("не нашлось ни одной ссылки на Google Fonts");
fs.rmSync(tmp, { recursive: true, force: true });
console.log("шрифты: файлов", files.size, "· правил", css.split("\n").length - 1, "· страниц", n);
