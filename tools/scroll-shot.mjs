import path from "node:path";
import { fileURLToPath } from "node:url";
import { createStaticServer } from "./server.mjs";
import { loadPlaywright } from "./global.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const route = process.argv[2] || "/index.html";
const outPrefix = process.argv[3] || "shot";
const server = createStaticServer(ROOT);
await new Promise((resolve) => server.listen(0, resolve));
const base = "http://127.0.0.1:" + server.address().port;
const pw = await loadPlaywright();
const browser = await pw.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto(base + route, { waitUntil: "networkidle" });
await page.evaluate(() => {
  document.querySelectorAll(".reveal").forEach((n) => n.classList.add("is-in"));
});
await page.waitForTimeout(300);
const height = await page.evaluate(() => document.body.scrollHeight);
console.log("page height:", height);
for (let i = 0, y = 0; y < height; i++, y += 850) {
  await page.evaluate((top) => window.scrollTo(0, top), y);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `/tmp/${outPrefix}-${String(i).padStart(2, "0")}.png` });
  if (i >= 9) break;
}
console.log("shots saved to /tmp/" + outPrefix + "-*.png");
await browser.close();
server.close();
