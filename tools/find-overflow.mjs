import path from "node:path";
import { fileURLToPath } from "node:url";
import { createStaticServer } from "./server.mjs";
import { loadPlaywright } from "./global.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const server = createStaticServer(ROOT);
await new Promise((resolve) => server.listen(0, resolve));
const url = "http://127.0.0.1:" + server.address().port;
const pw = await loadPlaywright();
const browser = await pw.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto(url + "/publishers.html", { waitUntil: "networkidle" });
const wide = await page.evaluate(() => {
  const out = [];
  document.querySelectorAll("*").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.right > 1281 && r.width > 40) {
      out.push({ cls: el.className && String(el.className).slice(0, 60), tag: el.tagName, right: Math.round(r.right), w: Math.round(r.width) });
    }
  });
  return out.slice(0, 12);
});
console.log(JSON.stringify(wide, null, 1));
await browser.close();
server.close();
