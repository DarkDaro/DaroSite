#!/usr/bin/env node
/* Лёгкая проверка прода: маршруты и ассеты должны отдавать 200,
   служебные пути — 404. Без зависимостей (node 18+, встроенный fetch).
   Запуск: node scripts/check-prod.mjs [--base https://darkdaro.github.io/DaroSite/] */

var BASE = "https://darkdaro.github.io/DaroSite/";
var arg = process.argv.indexOf("--base");
if (arg !== -1 && process.argv[arg + 1]) BASE = process.argv[arg + 1];
if (BASE[BASE.length - 1] !== "/") BASE += "/";

var MUST_200 = [
  "",
  "library.html",
  "book.html",
  "chapter.html?n=1",
  "world.html",
  "gallery.html",
  "about.html",
  "pitch.html",
  "sounds.html",
  "robots.txt",
  "sitemap.xml",
  "assets/css/main.css",
  "assets/js/app.js",
  "assets/audio/packs/ui-click.mp3"
];
var MUST_404 = ["rules/", "scripts/", "tools/", "SESSIONS.md", "package.json", "package-lock.json", "нет-такой-страницы.html"];

var failed = 0;

async function check(path, expect) {
  var url = BASE + path;
  try {
    var res = await fetch(url, { method: "GET", redirect: "follow" });
    var ok = res.status === expect;
    console.log((ok ? "OK  " : "FAIL") + " " + res.status + " (ожидался " + expect + ") " + path);
    if (!ok) failed += 1;
  } catch (error) {
    failed += 1;
    console.log("FAIL сеть " + path + " — " + error.message);
  }
}

(async function run() {
  console.log("check-prod: база " + BASE);
  for (var i = 0; i < MUST_200.length; i += 1) await check(MUST_200[i], 200);
  for (var j = 0; j < MUST_404.length; j += 1) await check(MUST_404[j], 404);
  if (failed) {
    console.log("check-prod: FAIL — провалено " + failed);
    process.exit(1);
  }
  console.log("check-prod: OK — маршрутов " + (MUST_200.length + MUST_404.length));
})();
