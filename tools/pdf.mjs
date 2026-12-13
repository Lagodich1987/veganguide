// PDF-версия гайда из готового сайта: node pdf.mjs <папка сайта после postbuild> <out.pdf>
// Главы идут как в оглавлении обложки, темы внутри главы — в порядке ссылок на странице главы.
// Берутся только канонические страницы (те, что в sitemap.xml). Ссылки между страницами становятся
// переходами внутри PDF, остальные ведут на сайт.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");

const [DIR, OUT] = process.argv.slice(2);
if (!DIR || !OUT) throw new Error("node pdf.mjs <папка сайта> <out.pdf>");
const ORIGIN = "https://veganguide.help";
const CHAPTERS = ["protein", "carbs", "fats", "micro", "taste", "dishes", "kitchen", "plate", "life", "train", "books", "research", "res", "minds", "tired"];

const read = (p) => fs.readFileSync(path.join(DIR, p, "index.html"), "utf8");
const has = (p) => fs.existsSync(path.join(DIR, p, "index.html"));
const locs = new Set([...fs.readFileSync(path.join(DIR, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(ORIGIN, "")));
const canonOf = (p) => { if (!has(p)) return null; const m = read(p).match(/rel="canonical" href="([^"]+)"/); return m ? m[1].replace(ORIGIN, "") : p; };
const id = (p) => "p" + p.replace(/\/+$/, "").replace(/\//g, "-");
const chapOf = (h) => (h.match(/<div id="chap" data-ch="([^"]+)"/) || [])[1];
const titleOf = (h) => ((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || "").replace(/<[^>]+>/g, "").trim();

// ---------- порядок страниц ----------
const order = [], seen = new Set(["/"]);
function visit(p, ch) {
  if (seen.has(p) || !locs.has(p) || !has(p)) return;
  seen.add(p); order.push(p);
  const main = read(p).split('<main class="wrap" id="app">')[1] || "";
  const body = main.split('<nav class="pager"')[0];
  for (const m of body.matchAll(/href="(\/[^"#?]*)"/g)) {
    const c = canonOf(m[1]);
    if (c && c.startsWith("/" + ch + "/")) visit(c, ch);
  }
}
for (const ch of CHAPTERS) visit("/" + ch + "/", ch);
const missing = [...locs].filter((p) => !seen.has(p));
if (missing.length) console.log("не попали в порядок, добавлены в конец своих глав:", missing.join(" "));
for (const p of missing) { const ch = p.split("/")[1], i = order.map((q) => q.split("/")[1]).lastIndexOf(ch); order.splice(i + 1, 0, p); seen.add(p); }

// ---------- содержимое ----------
const inPdf = new Set(order);
function fixLinks(html) {
  return html.replace(/href="(\/[^"]*)"/g, (_, u) => {
    const [pp, hash] = u.split("#"), c = canonOf(pp) || pp;
    if (c === "/") return `href="#cover"`;
    if (inPdf.has(c)) return `href="#${id(c)}"`;
    return `href="${ORIGIN}${u}"`;
  });
}
function chunk(p) {
  const h = read(p), ch = chapOf(h);
  let main = h.split('<main class="wrap" id="app">')[1].split("</main>")[0];
  main = main.replace(/<nav class="(?:pager|chnav)"[\s\S]*?<\/nav>/g, "").replace(/<a class="back"[^>]*>[\s\S]*?<\/a>/g, "");
  const top = p.split("/").length === 3; // страница главы
  return `<section class="pp${top ? " ch" : ""}" id="${id(p)}"><div id="chap" data-ch="${ch}"><main class="wrap" id="app">${fixLinks(main)}</main></div></section>`;
}

// обложка: заголовок, подзаголовок, тарелка и письмо автора (раскрытое)
const cov = read("/");
const covMain = cov.split('<main class="wrap" id="app">')[1].split("</main>")[0];
const letter = (covMain.match(/<div class="lb-body">([\s\S]*?)<\/div><\/details>/) || [])[1] || "";
const plate = (covMain.match(/<svg class="plate"[\s\S]*?<\/svg>/) || [""])[0].replace(/<a [^>]*>|<\/a>/g, "");
const lead = (covMain.match(/<p class="lead">([\s\S]*?)<\/p>/) || [])[1] || "";
const today = new Date().toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });

// оглавление
const CHNAME = {};
for (const ch of CHAPTERS) { const h = read("/" + ch + "/"); CHNAME[ch] = [(h.match(/id="bbch">([^<]*)</) || [])[1] || "", titleOf(h)]; }
const toc = CHAPTERS.map((ch) => `<li><a href="#${id("/" + ch + "/")}"><span>${CHNAME[ch][0].split(" · ")[0]}</span><b>${CHNAME[ch][1]}</b></a></li>`).join("");

const head = cov.slice(0, cov.indexOf("<body")).replace(/<script[\s\S]*?<\/script>/g, "").replace(/<link rel="canonical"[^>]*>/, "");
const css = `<style>
@page{size:A4;margin:16mm 14mm 18mm}
html,body{background:#fff!important}
*,*::before,*::after{animation:none!important;transition:none!important}
.rise i,.w i,[class*="reveal"]{opacity:1!important;transform:none!important}
.pp{break-before:page}
.pp .wrap{max-width:none!important;padding:0!important;margin:0!important}
.pp details{display:block}.pp details>summary{list-style:none}
.pp details:not([open])>*:not(summary){display:block!important}
.pp a.btn,.pp nav.chnav,.pp .totop,.pp .srch,.pp .filters,.pp .tabs button:not(.on){display:none!important}
.pp .card,.pp figure,.pp tr,.pp .ir,.pp .row,.pp .stat,.pp .ref,.pp li,.pp .recipe,.pp .xnote,.pp .fact,.pp .step{break-inside:avoid}
.pp #chap{min-height:0!important}
/* Chrome плохо разрывает сетки между страницами: крупные текстовые блоки — обычным потоком */
.pp .claim,.pp .stack,.pp .sec,.pp .group,.pp .prose{display:block!important}.pp .claim>*+*,.pp .stack>*+*{margin-top:12px}
.pp h1,.pp h2,.pp h3{break-after:avoid}
#cover{height:250mm;display:flex;flex-direction:column;justify-content:center;font-family:"Golos Text",sans-serif;color:#3B2346}
#cover h1{font:800 60px/1.02 "Rubik",sans-serif;letter-spacing:-.02em;margin:0 0 18px}
#cover .ld{font-size:20px;line-height:1.5;color:#5B4A62;max-width:150mm}
#cover svg{width:110mm;height:110mm;margin:14mm 0 10mm auto;overflow:visible}
#cover svg text{font:600 15px "Golos Text",sans-serif}
#cover .by{font-size:15px;color:#5B4A62;line-height:1.6}
#cover .by a{color:#3B2346}
.lt-pdf,.toc{break-before:page;font-family:"Golos Text",sans-serif;color:#3B2346}
.lt-pdf h2,.toc h2{font:700 34px/1.1 "Rubik",sans-serif;margin:0 0 18px}
.lt-pdf .wrap{max-width:none!important;padding:0!important}.lt-pdf summary{display:none!important}.lt-pdf details{border:0!important;padding:0!important;background:none!important}
.toc ol{list-style:none;padding:0;margin:0}
.toc li{border-bottom:1px solid rgba(59,35,70,.16)}
.toc a{display:flex;gap:14px;align-items:baseline;padding:11px 0;color:#3B2346;text-decoration:none}
.toc span{min-width:34mm;font-size:13px;color:#5B4A62}
.toc b{font:700 19px "Rubik",sans-serif}
.toc p{font-size:14px;color:#5B4A62;line-height:1.5;margin:22px 0 0}
</style>`;
const html = `${head}${css}</head><body>
<section id="cover"><h1>Гайд по веганскому питанию и жизни</h1><p class="ld">${lead}</p>${plate}
<p class="by">Лёша Лагодич · <a href="${ORIGIN}/">veganguide.help</a><br>Версия от ${today}. Самая свежая версия всегда на сайте.</p></section>
<section class="lt-pdf"><h2>Письмо от автора</h2><div id="chap" data-ch="cover"><main class="wrap" id="app"><details class="lt" id="letter" open><summary></summary><div class="lb-body">${fixLinks(letter)}</div></details></main></div></section>
<section class="toc"><h2>Оглавление</h2><ol>${toc}</ol><p>Ссылки внутри файла кликабельны: оглавление, перекрёстные ссылки и источники. Ссылки на сайт открываются в браузере.</p></section>
${order.map(chunk).join("\n")}
</body></html>`;

// ---------- печать ----------
const TMP = "__pdf.html";
fs.writeFileSync(path.join(DIR, TMP), html);
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".woff": "font/woff" };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]); let f = path.join(DIR, u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f));
}).listen(0, "127.0.0.1");
await new Promise((r) => srv.on("listening", r));
const browser = await chromium.launch();
const page = await browser.newPage();
await page.route(/goatcounter|zgo\.at|fonts\.(googleapis|gstatic)/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${srv.address().port}/${TMP}`, { waitUntil: "load", timeout: 120000 });
await page.evaluate(() => document.fonts.ready);
await page.emulateMedia({ media: "print" });
await page.pdf({
  path: OUT, format: "A4", printBackground: true, preferCSSPageSize: true, outline: true, tagged: true,
  displayHeaderFooter: true, headerTemplate: "<span></span>",
  footerTemplate: `<div style="width:100%;font:9px sans-serif;color:#7a6c80;padding:0 14mm;display:flex;justify-content:space-between"><span>Гайд по веганскому питанию и жизни · veganguide.help</span><span class="pageNumber"></span></div>`,
});
await browser.close(); srv.close();
fs.unlinkSync(path.join(DIR, TMP));
console.log("PDF:", OUT, "| страниц сайта в файле:", order.length, "| размер:", (fs.statSync(OUT).size / 1048576).toFixed(1), "МБ");
