// Ссылка на PDF-версию гайда внизу каждой страницы: node pdflink.mjs <папка сайта>
// Сам PDF собирает .github/workflows/pdf.yml после выкладки и кладёт в релиз «pdf» на GitHub.
import fs from "node:fs"; import path from "node:path";
const DIR = process.argv[2];
const URL = "https://github.com/Lagodich1987/veganguide/releases/download/pdf/veganguide.pdf";
const FOOT = `<footer class="vg-pdf" style="max-width:760px;margin:8px auto 0;padding:22px max(16px,env(safe-area-inset-left,0px)) calc(28px + env(safe-area-inset-bottom,0px));border-top:1.5px solid rgba(59,35,70,.16);font:500 15px/1.5 'Golos Text',system-ui,sans-serif;color:#5B4A62;text-align:center"><a href="${URL}" download style="color:#3B2346;font-weight:600;text-decoration:underline;text-decoration-color:#E8432E;text-underline-offset:3px">Скачать весь гайд в PDF</a><br><span style="font-size:13px">Обновляется вместе с сайтом</span></footer>\n`;
let n = 0;
function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) { walk(p); continue; }
    if (!f.endsWith(".html")) continue;
    let h = fs.readFileSync(p, "utf8");
    if (h.includes('class="vg-pdf"') || !h.includes('<script src="/app.js')) continue;
    h = h.replace('<script src="/app.js', () => FOOT + '<script src="/app.js');
    fs.writeFileSync(p, h); n++;
  }
}
walk(DIR);
console.log("ссылка на PDF: страниц", n);
