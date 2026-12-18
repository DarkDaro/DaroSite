/* Стресс-прогон звукового движка DaroSite: спам, гонки, деградации, повторяемость. */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createStaticServer } from "./server.mjs";
import { loadPlaywright } from "./global.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const server = createStaticServer(ROOT);
await new Promise((r) => server.listen(0, r));
const base = "http://127.0.0.1:" + server.address().port;
const pw = await loadPlaywright();
const browser = await pw.chromium.launch();

function playing(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("audio")]
      .filter((a) => a.src.includes(".mp3") && !a.paused && !a.src.includes("ui-"))
      .map((a) => a.src.split("/").pop())
  );
}

const out = {};
const errors = [];

// ===== 1. Спам кнопки «Звук» (10 быстрых кликов) =====
{
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push("spam-sound: " + e));
  await page.goto(base + "/index.html", { waitUntil: "networkidle" });
  await page.evaluate(() => window.SolSound.setEnabled(true)); /* opt-in: начинаем с включённого звука */
  const btn = "[data-sound-toggle]";
  for (let i = 0; i < 10; i++) await page.click(btn, { delay: 20 });
  await page.waitForTimeout(600); // больше гонки pause-таймера 340мс
  const state = await page.evaluate(() => ({
    pressed: document.querySelector("[data-sound-toggle]").getAttribute("aria-pressed"),
    muted: document.querySelector("[data-sound-toggle]").classList.contains("is-muted"),
    paused: [...document.querySelectorAll("audio")].every((a) => a.paused)
  }));
  out.spamSound = { expectPressed: "true" /* 10 переключений из ON — чёт */, ...state };
  await page.close();
}

// ===== 2. Гонка: двойной клик «Звук» внутри 340мс таймера =====
{
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push("race: " + e));
  await page.goto(base + "/index.html", { waitUntil: "networkidle" });
  await page.evaluate(() => window.SolSound.setEnabled(true));
  const btn = "[data-sound-toggle]";
  await page.click(btn); // off
  await page.click(btn, { delay: 60 }); // on в пределах таймера
  await page.waitForTimeout(700);
  const state = await page.evaluate(() => ({
    pressed: document.querySelector("[data-sound-toggle]").getAttribute("aria-pressed"),
    music: [...document.querySelectorAll("audio")].some((a) => a.src.includes("rain-heavy") && !a.paused)
  }));
  out.raceReenable = { expectOn: true, ...state };
  await page.close();
}

// ===== 3. Спам сценами на стенде (10 быстрых переключений) =====
{
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push("spam-scenes: " + e));
  await page.goto(base + "/sounds.html", { waitUntil: "networkidle" });
  await page.evaluate(() => document.querySelector("[data-scene='p1']").scrollIntoView({ block: "center" }));
  for (const k of ["p1", "p2", "p3", "dossier", "city", "sea", "weave", "station", "p3", "p2"]) {
    await page.click("[data-scene='" + k + "']");
  }
  await page.waitForTimeout(800);
  const state = await page.evaluate(() => ({
    pressed: document.querySelector("[data-scene='p2']").getAttribute("aria-pressed"),
    now: document.querySelector("[data-now-playing]").textContent,
    pressedCount: [...document.querySelectorAll("[data-scene]")].filter((b) => b.getAttribute("aria-pressed") === "true").length
  }));
  out.spamScenes = { expectNow: "Сейчас играет: Часть 2 — машины и гул.", ...state, tracks: await playing(page) };
  await page.close();
}

// ===== 4. Спам тумблера «Фон» (6 кликов) + ползунки в 0 =====
{
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push("spam-fon: " + e));
  await page.goto(base + "/sounds.html", { waitUntil: "networkidle" });
  await page.evaluate(() => document.querySelector("[data-fon-toggle]").scrollIntoView({ block: "center" }));
  for (let i = 0; i < 6; i++) await page.click("[data-fon-toggle]", { delay: 15 });
  await page.waitForTimeout(300);
  const fon = await page.evaluate(() => ({
    label: document.querySelector("[data-fon-toggle]").textContent,
    now: document.querySelector("[data-now-playing]").textContent,
    silent: [...document.querySelectorAll("audio")].every((a) => a.paused)
  }));
  // сцена при выключенном фоне + ползунки в 0
  await page.click("[data-scene='p3']");
  await page.evaluate(() => {
    const set = (sel, v) => { const i = document.querySelector(sel); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); };
    set("[data-volume]", 0); set("[data-music-gain]", 0); set("[data-fx-gain]", 0); set("[data-amb-gain]", 0);
  });
  const zeros = await page.evaluate(() => {
    const s = window.SolSound.getState();
    return { master: s.masterVolume, music: s.musicVolume, fx: s.effectVolume, layer: s.layerVolume };
  });
  out.spamFon = { expectLabel: "Фон: вкл" /* 6 переключений — чёт */, ...fon, zeros };
  await page.close();
}

// ===== 5. Ошибка трека не хоронит кнопку «Звук» =====
{
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push("track-error: " + e));
  await page.goto(base + "/index.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    const a = [...document.querySelectorAll("audio")][0];
    a.src = "assets/audio/нет-такого-файла.mp3";
    a.dispatchEvent(new Event("error"));
  });
  const afterError = await page.evaluate(() => ({
    disabled: document.querySelector("[data-sound-toggle]").disabled,
    blocked: document.querySelector("[data-sound-toggle]").classList.contains("is-blocked"),
    title: document.querySelector("[data-sound-toggle]").title
  }));
  // реальная сцена на стенде снимает is-blocked
  await page.goto(base + "/sounds.html", { waitUntil: "networkidle" });
  await page.evaluate(() => document.querySelector("[data-scene='p1']").scrollIntoView({ block: "center" }));
  await page.click("[data-scene='p1']");
  await page.waitForTimeout(500);
  const recovered = await page.evaluate(() => ({
    blocked: document.querySelector("[data-sound-toggle]").classList.contains("is-blocked"),
    playing: [...document.querySelectorAll("audio")].some((a) => a.src.includes("rain-heavy") && !a.paused)
  }));
  out.trackError = { afterError, recovered };
  await page.close();
}

// ===== 6. «Звук» возвращает фон; «Проверить музыку» при выключенном фоне =====
{
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push("fon-restore: " + e));
  /* Проверяем на главной: на стенде темы нет по дизайну — там фону нечего возвращать. */
  await page.goto(base + "/index.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    window.SolSound.setFonEnabled(false);
    window.SolSound.setEnabled(false); /* звук выкл, фон выкл */
    document.querySelector("[data-sound-toggle]").scrollIntoView({ block: "center" });
  });
  await page.click("[data-sound-toggle]");
  await page.waitForTimeout(400);
  const restored = await page.evaluate(() => ({
    fon: window.SolSound.getState().fonEnabled,
    btnPressed: document.querySelector("[data-sound-toggle]").getAttribute("aria-pressed"),
    playing: [...document.querySelectorAll("audio")].some((a) => a.src.includes("rain-heavy") && !a.paused)
  }));
  // «Проверить музыку» на about.html при выкл фоне
  await page.goto(base + "/about.html", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    window.SolSound.setFonEnabled(false);
    document.querySelector("[data-sound-test='music']").scrollIntoView({ block: "center" });
  });
  await page.click("[data-sound-test='music']");
  await page.waitForTimeout(500);
  const testMusic = await page.evaluate(() => ({
    fon: window.SolSound.getState().fonEnabled,
    playing: [...document.querySelectorAll("audio")].some((a) => a.src.includes("signal") && !a.paused)
  }));
  out.fonRestore = { restored, testMusic };
  await page.close();
}

// ===== 7. Озвучка: без голосов не падает; в досье помечается только нажатая =====
{
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push("voice: " + e));
  await page.goto(base + "/dossier.html?id=kira", { waitUntil: "networkidle" });
  const voiceButtons = await page.$$("[data-voice-kind]");
  await voiceButtons[0].click();
  await page.waitForTimeout(400);
  const marked = await page.evaluate(() =>
    [...document.querySelectorAll("[data-voice-kind]")].filter((b) => b.classList.contains("is-speaking")).length
  );
  await page.evaluate(() => window.SolSound.stopVoice());
  await page.waitForTimeout(200);
  const cleared = await page.evaluate(() =>
    [...document.querySelectorAll("[data-voice-kind]")].filter((b) => b.classList.contains("is-speaking")).length
  );
  out.voice = { marked, cleared, note: "в headless голосов нет — onstart не сработает, is-speaking не появится; важно отсутствие ошибок и сброс" };
  await page.close();
}

// ===== 8. Скрытие/возврат таба =====
{
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push("visibility: " + e));
  await page.goto(base + "/index.html", { waitUntil: "networkidle" });
  await page.evaluate(() => window.SolSound.setEnabled(true));
  await page.mouse.click(300, 300);
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const hidden = await page.evaluate(() => [...document.querySelectorAll("audio")].filter((a) => a.src.includes(".mp3") && !a.src.includes("ui-")).every((a) => a.paused));
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: false, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(500);
  const back = await playing(page);
  out.visibility = { hiddenPaused: hidden, backPlaying: back };
  await page.close();
}

// ===== 9. Повторяемость: глава 13 (part 2 → paper + hum-low) три раза =====
{
  const runs = [];
  for (let i = 0; i < 3; i++) {
    const page = await browser.newPage();
    page.on("pageerror", (e) => errors.push("repeat" + i + ": " + e));
    await page.goto(base + "/chapter.html?n=13", { waitUntil: "networkidle" });
    await page.evaluate(() => window.SolSound.setEnabled(true));
    await page.mouse.click(300, 300);
    await page.waitForTimeout(700);
    runs.push(await playing(page));
    await page.close();
  }
  out.constancy = { runs, identical: JSON.stringify(runs[0]) === JSON.stringify(runs[1]) && JSON.stringify(runs[1]) === JSON.stringify(runs[2]) };
}

// ===== 10. 404 и поведение тумблера фон на всех страницах =====
{
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push("p404: " + e));
  await page.goto(base + "/404.html", { waitUntil: "networkidle" });
  /* Opt-in: страница 404 гудит только при сохранённом согласии на звук. */
  await page.evaluate(() => localStorage.setItem("sol-sound", "1"));
  await page.reload({ waitUntil: "networkidle" });
  /* 404 — автономная страница со своим инлайн-гулом: нужен настоящий жест,
     синтетический pointerdown браузер правом на play() не наделяет. */
  await page.setViewportSize({ width: 1280, height: 900 });
  /* Инлайн-гул 404 создаёт Audio без appendChild — в DOM его нет.
     Ловим факт запуска перехватом Audio.prototype.play. */
  await page.evaluate(() => {
    window.__played = false;
    const orig = Audio.prototype.play;
    Audio.prototype.play = function () { window.__played = true; return orig.apply(this, arguments); };
  });
  await page.mouse.click(30, 650);
  await page.waitForTimeout(700);
  const played = await page.evaluate(() => window.__played);
  out.p404 = { played };
  await page.close();
}

console.log(JSON.stringify({ out, errors }, null, 1));
await browser.close();
server.close();
/* Гейт: ошибка звука — красный прогон. */
if (errors.length) {
  console.log("sound-stress: FAIL — ошибок " + errors.length);
  process.exitCode = 1;
} else {
  console.log("sound-stress: OK — секций " + Object.keys(out).length);
}
