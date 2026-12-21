/* Доступность шаг 3: аудит axe-core по ключевым страницам (desktop 1280 + mobile 390). */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2] || "http://localhost:8811/";
const PAGES = [
  { url: "index.html", name: "главная" },
  { url: "book.html", name: "книга" },
  { url: "chapter/01.html", name: "глава 01" },
  { url: "dossier/kira.html", name: "досье Киры" },
  { url: "map.html", name: "карта" },
  { url: "gallery.html", name: "галерея" },
  { url: "graph.html", name: "граф" },
  { url: "sounds.html", name: "стенд" }
];
const AXE = "https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js";
const axeSource = readFileSync("/tmp/axe.min.js", "utf8"); // скачан заранее

const browser = await chromium.launch();
const results = [];
for (const vp of [{ name: "desktop", width: 1280, height: 900 }, { name: "mobile", width: 390, height: 844 }]) {
  const page = await browser.newPage({ viewport: vp });
  for (const item of PAGES) {
    await page.goto(base + item.url, { waitUntil: "load" });
    await page.waitForTimeout(600);
    if (item.url === "sounds.html") await page.click("body"); // звук opt-in: активируем, чтобы раскрыть контент
    await page.evaluate(axeSource);
    const res = await page.evaluate(async () => {
      const out = await window.axe.run(document, {
        resultTypes: ["violations"],
        rules: { "region": { enabled: false } }
      });
      return out.violations.map(v => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.slice(0, 3).map(n => (n.target.join(" ") || "").slice(0, 120))
      }));
    });
    results.push({ vp: vp.name, page: item.name, violations: res });
  }
  await page.close();
}
await browser.close();

let serious = 0;
for (const r of results) {
  if (!r.violations.length) continue;
  for (const v of r.violations) {
    if (v.impact === "critical" || v.impact === "serious") serious += 1;
    console.log(`[${r.vp}] ${r.page}: ${v.id} (${v.impact})`);
    v.nodes.forEach(n => console.log("   ", n));
  }
}
console.log(serious === 0 ? "A11Y-AUDIT: OK" : `A11Y-AUDIT: ${serious} серьёзных нарушений`);
