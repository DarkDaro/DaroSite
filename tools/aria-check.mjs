/* Быстрая приёмка ARIA-комбобокса поиска: role, expanded, activedescendant */
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = process.argv[2] || "";
const base = arg.startsWith("http") ? arg : arg === "prod" ? "https://darkdaro.github.io/DaroSite/" : "file://" + ROOT + "/";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });

await page.goto(base + "index.html", { waitUntil: "load" });
await page.click("[data-open-search]");
await page.fill("#search-input", "Кира");
await page.waitForTimeout(700);

const input = page.locator("#search-input");
const expanded = await input.getAttribute("aria-expanded");
const active = await input.getAttribute("aria-activedescendant");
const optCount = await page.locator("#search-results [role='option']").count();
const selectedId = await page.locator("#search-results [aria-selected='true']").first().getAttribute("id");

console.log("expanded:", expanded, "| activedescendant:", active, "| options:", optCount, "| first selected id:", selectedId);
if (active && selectedId) {
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(200);
  console.log("after ArrowDown activedescendant:", await input.getAttribute("aria-activedescendant"));
}
const ok = expanded === "true" && optCount > 0 && !!selectedId && active === selectedId;
await browser.close();
if (!ok || errors.length) { console.log("errors:", errors.slice(0, 5)); console.log("ARIA-CHECK: FAIL"); process.exit(1); }
console.log("ARIA-CHECK: OK");
