/* Аудит мобильной производительности DaroSite: длинные задачи, FPS скролла,
   анимации на сенсорных экранах, утечки памяти по циклу навигации,
   поведение звукового движка при спаме кликов. */
import { createStaticServer } from "./server.mjs";
import { loadPlaywright } from "./global.mjs";
import { closeBrowser, closeServer } from "./close.mjs";

const here = new URL(".", import.meta.url).pathname;
const ROOT = path.resolve(here, "..");
import path from "node:path";

const server = createStaticServer(ROOT);
await new Promise((r) => server.listen(0, r));
const base = "http://127.0.0.1:" + server.address().port;
const pw = await loadPlaywright();
const browser = await pw.chromium.launch();

const ROUTES = ["/index.html", "/chapter.html?n=1", "/gallery.html", "/library.html", "/world.html"];
const out = {};
const errors = [];

async function mobilePage(opts = {}) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: opts.cpu || 1 });
  page.on("pageerror", (e) => errors.push("pageerror: " + e));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console: " + m.text());
  });
  return { page, cdp };
}

async function heap(page, cdp) {
  await cdp.send("HeapProfiler.collectGarbage");
  await page.waitForTimeout(120);
  return page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1024) : -1);
}

async function longTasks(page) {
  return page.evaluate(() => new Promise((resolve) => {
    const list = [];
    if (!window.PerformanceObserver) return resolve(list);
    const po = new PerformanceObserver((l) => {
      for (const e of l.getEntries()) list.push(Math.round(e.duration));
    });
    try { po.observe({ entryTypes: ["longtask"] }); } catch (e) { return resolve(list); }
    setTimeout(() => { po.disconnect(); resolve(list); }, 2000);
  }));
}

async function scrollFps(page) {
  return page.evaluate(() => new Promise((resolve) => {
    let frames = 0;
    const start = performance.now();
    function tick() {
      frames += 1;
      window.scrollTo(0, (performance.now() - start) * 1.5);
      if (performance.now() - start < 1000) requestAnimationFrame(tick);
      else resolve(frames);
    }
    requestAnimationFrame(tick);
  }));
}

// ===== 1. По маршрутам: ошибки, длинные задачи, FPS скролла, анимации =====
for (const route of ROUTES) {
  const { page, cdp } = await mobilePage({ cpu: 4 });
  await page.goto(base + route, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const tasks = await longTasks(page);
  const fps = await scrollFps(page);
  const anim = await page.evaluate(() => {
    const s = getComputedStyle(document.body, "::after");
    const header = getComputedStyle(document.querySelector(".site-header"));
    return {
      pageScan: s.animationName,
      headerBackdrop: header.backdropFilter || "none",
      headerAnim: header.animationName,
    };
  });
  out[route] = { longTasks: tasks.length, maxTaskMs: tasks.length ? Math.max(...tasks) : 0, scrollFps: fps, ...anim };
  await page.close();
}

// ===== 2. Утечка: цикл навигации, свалка до/после =====
{
  const { page, cdp } = await mobilePage();
  const cycle = ["/index.html", "/chapter.html?n=1", "/gallery.html", "/world.html", "/index.html"];
  await page.goto(base + "/index.html", { waitUntil: "networkidle" });
  const before = await heap(page, cdp);
  for (let i = 0; i < 3; i += 1) {
    for (const r of cycle) {
      await page.goto(base + r, { waitUntil: "networkidle" });
      await page.waitForTimeout(250);
    }
  }
  await page.goto(base + "/index.html", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const after = await heap(page, cdp);
  out.leakCycle = { beforeKB: before, afterKB: after, growthKB: after - before };
  await page.close();
}

// ===== 3. Звук: спам кликов на мобильной эмуляции =====
{
  const { page, cdp } = await mobilePage();
  const sampleReqs = [];
  page.on("request", (r) => { if (r.url().includes("packs/")) sampleReqs.push(r.url().split("/").pop()); });
  await page.goto(base + "/index.html", { waitUntil: "networkidle" });
  await page.click("[data-sound-toggle]");
  await page.waitForTimeout(300);
  for (let i = 0; i < 30; i += 1) await page.click("main a, main button", { timeout: 300 }).catch(() => {});
  await page.waitForTimeout(800);
  const audioCount = await page.evaluate(() => document.querySelectorAll("audio").length);
  const mem = await heap(page, cdp);
  out.soundSpam = { audioElements: audioCount, sampleRequests: new Set(sampleReqs).size, heapKB: mem };
  await page.close();
}

console.log(JSON.stringify(out, null, 2));
console.log("errors:", errors.length ? errors.slice(0, 10) : "none");
/* Ошибка в прогоне — красный код выхода, как у других гейтов. */
if (errors.length) process.exitCode = 1;
await closeBrowser(browser);
await closeServer(server);
