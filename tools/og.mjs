// Картинки превью для соцсетей в дизайне «Тарелка» (с 13.12.2026).
// Одна картинка:  node og.mjs <out.jpg|png> "<надпись сверху>" "<заголовок>" ["<подпись>"]
// Как модуль:     import { renderOg } from "./og.mjs"; await renderOg([{ out, eyebrow, title, lead }])
// Шрифты Rubik и Golos Text берутся с npm (Fontsource), проверяются по sha512 и встраиваются в страницу.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);

const FONTS = [
  { tgz: "https://registry.npmjs.org/@fontsource/rubik/-/rubik-5.3.1.tgz", sha512: "QU6umDA1tqXYF9ryLhGa7VzA2BIV6fsALfEICmj4B89N+x4cT9utW07gm1JE0raPl3FqPfbnrXoLUGEKNaiksA==", faces: [["Rubik", 800, "rubik-cyrillic-800-normal.woff2"], ["Rubik", 800, "rubik-latin-800-normal.woff2"]] },
  { tgz: "https://registry.npmjs.org/@fontsource/golos-text/-/golos-text-5.3.1.tgz", sha512: "/t2EtyLC18NR4LiE2r1vbUbcnJyVVovmIkiNZsc1e8xon1BR76xmHLzGiiclP8EP31Vfw2kfyEUpdtuFPvn7Vg==", faces: [["Golos Text", 500, "golos-text-cyrillic-500-normal.woff2"], ["Golos Text", 500, "golos-text-latin-500-normal.woff2"], ["Golos Text", 600, "golos-text-cyrillic-600-normal.woff2"], ["Golos Text", 600, "golos-text-latin-600-normal.woff2"]] },
];

async function fontCss() {
  const dir = path.join(os.tmpdir(), "vg-og-fonts");
  fs.mkdirSync(dir, { recursive: true });
  let css = "";
  for (const f of FONTS) {
    const name = path.basename(f.tgz, ".tgz"), into = path.join(dir, name);
    if (!fs.existsSync(path.join(into, "package"))) {
      const buf = Buffer.from(await (await fetch(f.tgz)).arrayBuffer());
      if (crypto.createHash("sha512").update(buf).digest("base64") !== f.sha512) throw new Error("не совпала контрольная сумма " + name);
      fs.mkdirSync(into, { recursive: true });
      fs.writeFileSync(path.join(into, "p.tgz"), buf);
      execFileSync("tar", ["xzf", "p.tgz"], { cwd: into });
    }
    for (const [fam, w, file] of f.faces) {
      const b64 = fs.readFileSync(path.join(into, "package", "files", file)).toString("base64");
      css += `@font-face{font-family:"${fam}";font-weight:${w};src:url(data:font/woff2;base64,${b64}) format("woff2")}`;
    }
  }
  return css;
}

// какой сектор тарелки подсветить: первые четыре главы
const SLICE = { "Белок": 1, "Углеводы": 2, "Жиры": 3, "Витамины": 4 };
function plate(eyebrow) {
  const k = Object.keys(SLICE).find((n) => eyebrow.includes(n));
  const on = k ? SLICE[k] : 0, op = (i) => (on && on !== i ? ' opacity=".22"' : "");
  return `<svg class="pl" viewBox="0 0 320 320"><circle cx="160" cy="168" r="150" fill="#3B2346" opacity=".08"/><circle cx="160" cy="160" r="150" fill="#fff" stroke="rgba(59,35,70,.14)" stroke-width="2"/><circle cx="160" cy="160" r="122" fill="#fff" stroke="rgba(59,35,70,.1)" stroke-width="2"/>`
    + `<path d="M160 160 L160 46 A114 114 0 0 1 274 160 Z" fill="#8FAE4F"${op(1)}/><path d="M160 160 L274 160 A114 114 0 0 1 160 274 Z" fill="#F2C14E"${op(2)}/><path d="M160 160 L160 274 A114 114 0 0 1 46 160 Z" fill="#3B2346"${op(3)}/><path d="M160 160 L46 160 A114 114 0 0 1 160 46 Z" fill="#E8432E"${op(4)}/>`
    + `<circle cx="160" cy="160" r="34" fill="#fff"/><g transform="translate(226 96) scale(2.5) translate(-19.6 -48)"><path d="M46 16C28 16 18 26 18 40c0 3 .6 5.6 1.6 8C24 36 32 28 42 24c-8 6-14 14-17 26 2 .6 4 1 6 1 14 0 19-16 15-35z" fill="#2F6B3A"/></g></svg>`;
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
function page(fonts, { eyebrow, title, lead }) {
  return `<!doctype html><meta charset="utf-8"><style>${fonts}
html,body{margin:0}body{width:1200px;height:630px;background:#fff;color:#3B2346;overflow:hidden;position:relative;font-family:"Golos Text",sans-serif}
.pl{position:absolute;width:440px;height:440px;right:-50px;top:110px;overflow:visible}
.box{position:absolute;left:84px;top:0;bottom:0;width:690px;display:flex;flex-direction:column;justify-content:center}
.e{font-size:28px;font-weight:600;color:#5B4A62;line-height:1.2}
.t{font-family:"Rubik",sans-serif;font-weight:800;line-height:1.02;letter-spacing:-.02em;margin:22px 0 0;text-wrap:balance}
.l{font-size:30px;font-weight:500;line-height:1.35;color:#5B4A62;margin:26px 0 0;max-width:640px}
.f{position:absolute;left:84px;bottom:52px;font-size:24px;font-weight:600;color:#5B4A62}
.f b{color:#E8432E;font-weight:600}
</style>${plate(eyebrow)}<div class="box"><div class="e">${esc(eyebrow)}</div><div class="t">${esc(title)}</div>${lead ? `<div class="l">${esc(lead)}</div>` : ""}</div><div class="f">veganguide<b>.</b>help</div>`;
}

export async function renderOg(items) {
  const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
  const fonts = await fontCss();
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const it of items) {
    await p.setContent(page(fonts, it));
    await p.evaluate(async () => {
      await document.fonts.ready;
      const t = document.querySelector(".t"), max = it_lead() ? 290 : 350;
      function it_lead() { return !!document.querySelector(".l") }
      let s = 96; t.style.fontSize = s + "px";
      while (s > 44 && t.offsetHeight > max) { s -= 4; t.style.fontSize = s + "px"; }
    });
    fs.mkdirSync(path.dirname(it.out), { recursive: true });
    const png = it.out.endsWith(".png");
    await p.screenshot({ path: it.out, type: png ? "png" : "jpeg", ...(png ? {} : { quality: 88 }) });
  }
  await b.close();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [out, eyebrow, title, lead] = process.argv.slice(2);
  await renderOg([{ out, eyebrow, title, lead }]);
}
