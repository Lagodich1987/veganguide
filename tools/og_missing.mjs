// Дорисовывает картинки превью для новых страниц по отчёту сборки: node og_missing.mjs <папка сайта>
import fs from "node:fs"; import path from "node:path";
import { renderOg } from "./og.mjs";
const OUT = process.argv[2];
const rep = JSON.parse(fs.readFileSync(path.join(OUT, "..", "build-report.json"), "utf8"));
const un = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const items = rep.needOg.map((p) => {
  const h = fs.readFileSync(path.join(OUT, p, "index.html"), "utf8");
  const eb = un(h.match(/id="bbch">([^<]*)</)[1]), t = un(h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, "")).trim();
  const out = path.join(OUT, "og", p.replace(/^\/|\/$/g, "").replace(/\//g, "-") + ".jpg");
  console.log("превью:", out, "|", eb, "|", t);
  return { out, eyebrow: eb, title: t };
});
await renderOg(items);
