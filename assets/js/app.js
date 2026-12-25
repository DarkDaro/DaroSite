/* Страницы архива. Классический скрипт, без модулей и сетевых запросов. */

(function () {
  "use strict";

  var SITE = window.SITE;
  var U = window.Util;
  var main = document.getElementById("main");
  var page = document.body.dataset.page || "home";
  var esc = U.esc;

  var imageLabels = {
    "tokyo-rain": "Токио, дождь",
    "hk-street": "Гонконг, ночная улица",
    "hk-neon": "Неоновые вывески",
    "nyc-night": "Ночной город",
    "dam-fog": "Мост в тумане",
    "port-night": "Порт ночью",
    "salt-fields": "Соляные поля",
    "station-zero": "Тоннель метро",
    "archive": "Серверные стойки",
    "z9-town": "Оставленный город",
    "z9-factory": "Затопленный цех",
    "weave-board": "Печатная плата",
    "clinic-ampoules": "Ампулы в шкафу",
    "docks": "Портовые краны",
    "quiet": "Фигура в свете",
    "silhouette": "Силуэт у неона",
    "kira": "Портрет № 14",
    "nora": "Портрет № 21",
    "ada": "Портрет № 08",
    "teo": "Портрет № 03",
    "mark": "Портрет № 00"
  };

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function norm(value) {
    return String(value == null ? "" : value).toLowerCase().replace(/ё/g, "е");
  }

  function byName(a, b) {
    return String(a.name).localeCompare(String(b.name), "ru");
  }

  function statusClass(status) {
    var value = norm(status);
    if (/опубликовано|издан|действует|жив|жива|открыт|разрешён/.test(value)) return "status--live";
    if (/удалён|закрыт|запрещён|не подтверждён|мёртв/.test(value)) return "status--dead";
    return "";
  }

  function badge(status) {
    return '<span class="status ' + statusClass(status) + '">' + esc(status) + "</span>";
  }

  function findChapter(n) {
    return SITE.chapters.find(function (chapter) { return chapter.n === Number(n); });
  }

  function findCharacter(id) {
    return SITE.characters.find(function (item) { return item.id === id; });
  }

  function findLocation(id) {
    return SITE.locations.find(function (item) { return item.id === id; });
  }

  function findCorp(id) {
    return SITE.corporations.find(function (item) { return item.id === id; });
  }

  function findImplant(id) {
    return SITE.implants.find(function (item) { return item.id === id; });
  }

  function findWeapon(id) {
    return SITE.weapons.find(function (item) { return item.id === id; });
  }

  function findEntity(id) {
    if (!id) return null;
    var char = findCharacter(id);
    if (char) return { kind: "character", item: char };
    var location = findLocation(id);
    if (location) return { kind: "location", item: location };
    var corp = findCorp(id);
    if (corp) return { kind: "corporation", item: corp };
    var implant = findImplant(id);
    if (implant) return { kind: "implant", item: implant };
    var weapon = findWeapon(id);
    if (weapon) return { kind: "weapon", item: weapon };
    return null;
  }

  function entityUrl(id) {
    return findEntity(id) ? U.dossierUrl(id) : "#";
  }

  function entityName(id) {
    var found = findEntity(id);
    return found ? found.item.name : id;
  }

  function entityKindLabel(kind) {
    return { character: "Досье", location: "Локация", corporation: "Организация", implant: "Имплантат", weapon: "Вооружение" }[kind] || "Материал";
  }

  function sectionHead(number, title) {
    return '<div class="section-head"><span class="num">' + esc(number) + "</span><h2>" + esc(title) + "</h2></div>";
  }

  function pageHead(eyebrow, title, lead, meta) {
    return '<header class="page-head"><div class="wrap"><p class="eyebrow">' + esc(eyebrow) + "</p><h1>" + esc(title) + "</h1>" +
      (lead ? '<p class="lead">' + esc(lead) + "</p>" : "") +
      (meta ? '<div class="page-head-meta">' + meta.map(function (item) { return '<span class="meta">' + esc(item) + "</span>"; }).join("") + "</div>" : "") +
      "</div></header>";
  }

  function crumbs(items) {
    return '<div class="wrap"><nav class="crumbs meta" aria-label="Хлебные крошки">' + items.map(function (item, i) {
      return (i ? "<span>/</span>" : "") + '<a href="' + item.href + '">' + esc(item.label) + "</a>";
    }).join("") + "</nav></div>";
  }

  function seamBlock(text) {
    if (!text) return "";
    return '<div class="wrap"><p class="seam"><b>Слой 2.</b> ' + esc(text) + "</p></div>";
  }

  /* Доступ к главам: 1..OPEN_FULL открыты целиком, далее фрагменты
     до OPEN_PREVIEW, остальные закрыты («в архиве»). Решение автора
     2026-12-03, вариант Б; текст в data.js не удаляется. */
  var OPEN_FULL = 5;
  var OPEN_PREVIEW = 10;

  function accessState(chapter) {
    if (chapter.n <= OPEN_FULL) return "full";
    if (chapter.n <= OPEN_PREVIEW) return "preview";
    return "closed";
  }

  function accessLabel(state) {
    return state === "full" ? "открыта" : state === "preview" ? "фрагмент" : "в архиве";
  }

  function tocItem(chapter) {
    var state = accessState(chapter);
    return '<a class="toc-item' + (state === "closed" ? " toc-item--closed" : "") + '" href="' + U.chapterUrl(chapter.n) + '"><span class="n">' + pad(chapter.n) + '</span><span class="t">' + esc(chapter.title) + '</span><span class="s">' + esc(accessLabel(state)) + "</span></a>";
  }

  function latestPublishedChapter() {
    return SITE.chapters.reduce(function (max, chapter) {
      return chapter.status === "опубликовано" && accessState(chapter) === "full" ? Math.max(max, chapter.n) : max;
    }, 1);
  }

  function lastReading() {
    try {
      var raw = window.localStorage.getItem("sol-reader-last");
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !data.n) return null;
      var chapter = findChapter(data.n);
      if (!chapter) return null;
      return {
        chapter: chapter,
        percent: Math.max(0, Math.min(100, Math.round(Number(data.percent) || 0)))
      };
    } catch (error) {
      return null;
    }
  }

  function continueReadingBlock() {
    var last = lastReading();
    if (!last) return "";
    return '<a class="continue-card" href="' + U.chapterUrl(last.chapter.n) + '">' +
      '<span class="cc-kicker">Продолжить чтение</span>' +
      '<span class="cc-title">Глава ' + last.chapter.n + ". " + esc(last.chapter.title) + '</span>' +
      '<span class="cc-progress">' + last.percent + "%</span>" +
      "</a>";
  }

  /* Случайная открытая глава: кнопка в блоке действий на главной и в книге. */
  function randomChapterUrl() {
    var full = SITE.chapters.filter(function (chapter) { return chapter.status === "опубликовано" && accessState(chapter) === "full"; });
    if (!full.length) return "chapter.html?n=1";
    return U.chapterUrl(full[Math.floor(Math.random() * full.length)].n);
  }

  function infoCard(title, text) {
    return '<article class="info-card"><h3>' + esc(title) + '</h3><p class="meta meta--plain">' + esc(text) + "</p></article>";
  }

  function contactBlock(showHeading) {
    var contact = SITE.contact || {};
    var email = String(contact.email || "").trim();
    var telegram = String(contact.telegram || "").trim().replace(/^@/, "");
    var actions = [];
    if (email) actions.push('<a class="link-arrow" href="mailto:' + esc(email) + '">Написать по email</a>');
    if (telegram) actions.push('<a class="link-arrow" href="https://t.me/' + encodeURIComponent(telegram) + '" target="_blank" rel="noopener">Написать в Telegram</a>');
    var heading = showHeading === false ? "" : '<p class="eyebrow">контакт для прав</p>';
    if (!actions.length) {
      return '<div class="contact-block">' + heading +
        '<p>' + esc(contact.note || "Запросы на рукопись и права: через архив проекта.") + '</p></div>';
    }
    return '<div class="contact-block">' + heading +
      '<p>' + esc(contact.note || "Запросы на рукопись и права.") + '</p>' +
      '<div class="sub-actions">' + actions.join("") + '</div></div>';
  }

  function voiceButton(kind, id) {
    return '<button type="button" class="filter-toggle voice-btn" data-voice-kind="' + esc(kind) + '" data-voice-id="' + esc(id) + '" aria-pressed="false" title="Экспериментальная озвучка локальным голосом браузера">Озвучить</button>';
  }

  function chapterVoiceButton(n) {
    return '<button type="button" class="filter-toggle voice-btn" data-voice-chapter="' + n + '" aria-pressed="false" title="Экспериментальная озвучка локальным голосом браузера">Озвучить</button>';
  }

  function characterCard(item) {
    var visual = item.portrait
      ? U.plate(item.portrait, { alt: item.name, cls: "plate--tall", focus: item.focus, sizes: "(max-width: 680px) 100vw, (max-width: 1100px) 33vw, 25vw" })
      : '<span class="plate plate--tall portrait-fallback"><span class="pf-mark">' + esc(initials(item.name)) + '</span><span class="pf-label">портрет не открыт</span></span>';
    return '<a class="card character-card" href="' + U.dossierUrl(item.id) + '"><span class="character-visual">' + visual +
      '<span class="character-status">' + badge(item.status) + "</span></span>" +
      "<h3>" + esc(item.name) + '</h3><span class="card-sub">' + esc(item.role) + '</span><span class="meta">' + esc(item.faction) + " / гл. " + item.firstChapter + "</span></a>";
  }

  function characterRow(item, i) {
    return '<a class="index-row" href="' + U.dossierUrl(item.id) + '"><span class="n">' + pad(i + 1) + '</span><span class="t">' + esc(item.name) + '</span><span class="d">' + esc(item.role) + ", " + esc(item.faction) + '</span><span class="m">' + esc(item.status) + " / гл. " + item.firstChapter + "</span></a>";
  }

  function initials(name) {
    return String(name).split(/\s+/).slice(0, 2).map(function (part) { return part.charAt(0); }).join("");
  }

  function locationCard(item) {
    return '<a class="card" href="' + U.dossierUrl(item.id) + '">' +
      U.plate(item.img, { alt: item.name, cls: "plate--wide", focus: item.focus, sizes: "(max-width: 680px) 100vw, (max-width: 1100px) 50vw, 33vw" }) +
      "<h3>" + esc(item.name) + '</h3><span class="card-sub">' + esc(item.tier) + " / " + esc(item.control) + '</span><span class="meta">' + esc(item.access) + "</span></a>";
  }

  function orgCard(item) {
    return '<a class="org-card" href="' + U.dossierUrl(item.id) + '"><span class="org-seal" aria-hidden="true">' + esc(initials(item.name)) + '</span><span class="org-body"><span class="eyebrow">' + esc(item.sector) + "</span><h3>" + esc(item.name) + "</h3><p>" + esc(item.summary) + '</p><span class="meta">' + esc(item.status) + " / " + esc(item.founded) + "</span></span></a>";
  }

  function galleryFigure(item, options) {
    options = options || {};
    var ratio = item.ratio === "wide" ? "plate--wide" : "plate--tall";
    var inner = item.cover
      ? U.cover(item.cover)
      : U.img(item.img, { alt: item.title, focus: item.focus, sizes: options.sizes || "(max-width: 680px) 100vw, (max-width: 1100px) 50vw, 40vw" });
    var button = '<button class="plate ' + (item.cover ? "cover-plate" : ratio) + '" type="button" data-lightbox="' + item.id + '" aria-label="Открыть пластину: ' + esc(item.title) + '">' + inner + "</button>";
    var link = options.link ? '<a class="plate ' + (item.cover ? "cover-plate" : ratio) + '" href="' + options.link + '" aria-label="' + esc(item.title) + '">' + inner + "</a>" : button;
    var service = [];
    if (item.chapter) service.push('<a class="seam-inline" href="' + U.chapterUrl(item.chapter) + '">глава ' + item.chapter + "</a>");
    var found = findEntity(item.entity);
    if (found) service.push('<a class="seam-inline" href="' + U.dossierUrl(item.entity) + '">досье: ' + esc(found.item.name) + "</a>");
    return '<figure class="gallery-item span-' + item.span + '">' + link + '<figcaption><span class="g-title">' + esc(item.title) + '</span><span class="g-meta">' + esc(item.note) + "</span>" + (service.length ? '<span class="g-service">' + service.join("") + "</span>" : "") + "</figcaption></figure>";
  }

  function chapterNotes(chapter) {
    var notes = [];
    SITE.glossary.forEach(function (term) {
      if (term.chapters.indexOf(chapter.n) !== -1) notes.push({ type: "Термин", title: term.term, href: "glossary.html#term-" + (SITE.glossary.indexOf(term) + 1) });
    });
    SITE.characters.forEach(function (item) {
      if (item.firstChapter === chapter.n) notes.push({ type: "Досье", title: item.name, href: U.dossierUrl(item.id) });
    });
    SITE.locations.forEach(function (item) {
      if (item.firstChapter === chapter.n) notes.push({ type: "Локация", title: item.name, href: U.dossierUrl(item.id) });
    });
    return notes;
  }

  function textWords(text) {
    return text ? text.split(/\s+/).filter(Boolean).length : 0;
  }

  function readingTime(text) {
    return Math.max(1, Math.round(textWords(text) / 180));
  }

  function paragraphs(text) {
    var index = 0;
    return text.split(/\n\s*\n/).map(function (part) { return part.trim(); }).filter(Boolean).map(function (part) {
      var dateStart = index === 0 && /^\d{1,2}\s+[а-яё]+(?:\s+\d{4})?,\s+\d{1,2}:\d{2}/i.test(part);
      index += 1;
      return "<p" + (dateStart ? ' class="no-dropcap"' : "") + ">" + esc(part.replace(/\n/g, " ")) + "</p>";
    }).join("");
  }

  function notFound(message) {
    main.innerHTML = pageHead("404 / архив", "Материал не найден", message || "В архиве нет такой записи. Возможно, она удалена или ещё не описана.") +
      '<section class="section"><div class="wrap"><a class="link-arrow" href="index.html">На главную</a> <a class="link-arrow" href="library.html">В библиотеку</a></div></section>';
    document.title = "Материал не найден / Соляной протокол";
  }

  /* Главная */

  /* Машинка на главной: телетайп служебных строк с тиками. */

  var MACHINE_KEY = "sol-machine";
  var MACHINE_TEMPOS = [70, 100, 140];
  var machineLines = [
    "Дождь по расписанию: окно 04:20 — 06:05",
    "Соль в вентиляции — в пределах нормы",
    "Полотно активно, узел 12 отвечает",
    "Допуск отозван: сектор Т-4",
    "Точка впрыска 34 — под наблюдением",
    "Дамба: стык двенадцать, стёкла целы",
    "Тихий Свет: канал открыт до утра"
  ];

  function readMachineState() {
    var def = { on: true, sound: true, tempo: 100 };
    try {
      var raw = window.localStorage.getItem(MACHINE_KEY);
      if (!raw) return def;
      var data = JSON.parse(raw);
      return {
        on: data.on !== false,
        sound: data.sound !== false,
        tempo: MACHINE_TEMPOS.indexOf(Number(data.tempo)) !== -1 ? Number(data.tempo) : 100
      };
    } catch (error) { return def; }
  }

  function writeMachineState(state) {
    try { window.localStorage.setItem(MACHINE_KEY, JSON.stringify(state)); } catch (error) { /* без хранилища */ }
  }

  function initMachine() {
    var box = main.querySelector("[data-machine]");
    if (!box) return;
    var screen = box.querySelector("[data-machine-screen]");
    if (!screen) return;
    var state = readMachineState();
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) state.on = false;
    var lineIndex = Math.floor(Math.random() * machineLines.length);
    var row = null;
    var text = "";
    var typed = 0;
    var timer = 0;

    function syncControls() {
      var pauseBtn = box.querySelector("[data-machine-pause]");
      var soundBtn = box.querySelector("[data-machine-sound]");
      if (pauseBtn) {
        pauseBtn.setAttribute("aria-pressed", state.on ? "false" : "true");
        pauseBtn.textContent = state.on ? "пауза" : "пуск";
      }
      if (soundBtn) soundBtn.setAttribute("aria-pressed", state.sound ? "true" : "false");
      box.querySelectorAll("[data-machine-tempo]").forEach(function (btn) {
        btn.setAttribute("aria-pressed", Number(btn.getAttribute("data-machine-tempo")) === state.tempo ? "true" : "false");
      });
    }

    function typeNext() {
      text = machineLines[lineIndex % machineLines.length];
      lineIndex += 1;
      typed = 0;
      row = document.createElement("span");
      row.className = "machine-line";
      screen.appendChild(row);
      while (screen.children.length > 4) screen.removeChild(screen.firstChild);
      schedule();
    }

    function schedule() {
      timer = window.setTimeout(step, state.tempo);
    }

    function step() {
      timer = 0;
      typed += 1;
      row.textContent = text.slice(0, typed);
      if (state.sound && window.SolSound) window.SolSound.effect("tick");
      if (typed < text.length) schedule();
      else timer = window.setTimeout(typeNext, 1500 + Math.round(Math.random() * 1300));
    }

    function start() {
      if (timer || !state.on) return;
      if (!row || typed >= text.length) typeNext();
      else schedule();
    }

    function stop() {
      if (timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
    }

    box.addEventListener("click", function (event) {
      var btn = event.target.closest("button");
      if (!btn) return;
      if (btn.hasAttribute("data-machine-pause")) {
        state.on = !state.on;
        writeMachineState(state);
        if (state.on) start();
        else stop();
      } else if (btn.hasAttribute("data-machine-sound")) {
        state.sound = !state.sound;
        writeMachineState(state);
      } else if (btn.hasAttribute("data-machine-tempo")) {
        state.tempo = Number(btn.getAttribute("data-machine-tempo")) || 100;
        writeMachineState(state);
      } else return;
      syncControls();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else start();
    });

    syncControls();
    if (state.on) start();
    else {
      row = document.createElement("span");
      row.className = "machine-line";
      row.textContent = "Полотно-7: ввод приостановлен.";
      screen.appendChild(row);
    }
  }

  function renderHome() {
    var accessGroups = [
      { state: "full", title: "Открыто целиком" },
      { state: "preview", title: "Фрагментом" },
      { state: "closed", title: "В архиве" }
    ];
    var chapterGroups = accessGroups.map(function (group) {
      var list = SITE.chapters.filter(function (chapter) { return accessState(chapter) === group.state; });
      if (!list.length) return "";
      return '<div class="part-block"><div class="part-head"><h3>' + group.title + '</h3><span class="meta">' + list.length + " " + U.plural(list.length, ["глава", "главы", "глав"]) + '</span></div><div class="toc">' + list.map(tocItem).join("") + "</div></div>";
    }).join("");
    var worldLinks = [
      { label: "Персонажи", href: "characters.html", count: SITE.characters.length, num: "01" },
      { label: "Локации", href: "locations.html", count: SITE.locations.length, num: "02" },
      { label: "Организации", href: "corporations.html", count: SITE.corporations.length, num: "03" },
      { label: "Имплантаты", href: "implants.html", count: SITE.implants.length, num: "04" },
      { label: "Вооружение", href: "weapons.html", count: SITE.weapons.length, num: "05" }
    ];
    main.innerHTML =
      '<section class="cover"><div class="wrap">' +
        '<div class="cover-top"><span class="meta">Архив Кассия / 2026</span><span class="meta">Роман / открыто 5 из 34 глав / слой 2</span></div>' +
        '<div class="signal-strip" aria-hidden="true"><div class="signal-track">' +
          ["Дождь по расписанию", "Соль в вентиляции", "Полотно активно", "Допуск отозван", "Точка впрыска 34", "Дождь по расписанию", "Соль в вентиляции", "Полотно активно", "Допуск отозван", "Точка впрыска 34"].map(function (text) { return "<span>" + text + "</span>"; }).join("") +
        "</div></div>" +
        '<div class="grid cover-grid">' +
          '<div class="cover-text"><div>' +
            '<h1 class="cover-title"><span>Соляной</span><span class="second">протокол</span></h1>' +
            '<div class="cover-sub"><span class="eyebrow">роман</span><span class="meta">Илья Верес</span><span class="meta">2026</span><span class="meta">демонстрационный материал</span></div>' +
            '<blockquote class="cover-epigraph">«Дождь идёт по расписанию. Соль не спрашивает.»<cite>Из служебной записки «Тихого Света»</cite></blockquote>' +
            '<div class="machine" data-machine aria-label="Служебная машинка архива">' +
              '<div class="machine-head"><span class="machine-title">Полотно-7 / служебный ввод</span>' +
                '<span class="machine-tools">' +
                  '<button class="machine-btn" type="button" data-machine-pause aria-pressed="false">пауза</button>' +
                  '<button class="machine-btn" type="button" data-machine-sound aria-pressed="true">тики</button>' +
                  '<span class="machine-tempo" role="group" aria-label="Темп печати">' +
                    '<button class="machine-btn" type="button" data-machine-tempo="140" aria-pressed="false">0.7×</button>' +
                    '<button class="machine-btn" type="button" data-machine-tempo="100" aria-pressed="true">1×</button>' +
                    '<button class="machine-btn" type="button" data-machine-tempo="70" aria-pressed="false">1.4×</button>' +
                  "</span>" +
                "</span>" +
              "</div>" +
              '<div class="machine-screen" data-machine-screen aria-live="off"></div>' +
            "</div>" +
          "</div>" +
          '<div class="cover-actions"><a class="link-arrow" href="book.html">Открыть книгу</a><a class="link-arrow" href="chapter.html?n=1">Читать первую главу</a><a class="link-arrow" href="' + randomChapterUrl() + '" data-random-chapter>Случайная глава</a></div>' +
          continueReadingBlock() +
          "</div>" +
          '<div class="cover-side"><div class="cover-image">' +
            U.img("dam-fog", { alt: "Стеклянная дамба в тумане", loading: "eager", sizes: "(max-width: 900px) 100vw, 42vw" }) +
            '<div class="cover-image-label"><span class="big">Стеклянная дамба</span><span class="meta">Кассий / 04:20</span></div>' +
          '</div><div class="cover-imprint"><span class="meta">том I</span><span class="meta">из архива «Тихий Свет»</span></div></div>' +
        "</div>" +
        '<span class="cover-mark">архив / роман / Кассий</span>' +
      "</div></section>" +

      '<section class="section"><div class="wrap">' +
        sectionHead("01 / содержание", "Главы романа") +
        '<div class="part-stack">' + chapterGroups + "</div>" +
        '<div class="mt-24"><a class="link-arrow" href="book.html#contents">Полное содержание</a></div>' +
      "</div></section>" +

      '<section class="section"><div class="wrap">' +
        sectionHead("02 / мир", "Пять входов в Кассий") +
        '<div class="world-cats">' + worldLinks.map(function (item) {
          return '<a class="world-cat" href="' + item.href + '"><span class="num">' + item.num + "</span><h3>" + esc(item.label) + '</h3><span class="meta">' + item.count + " " + U.plural(item.count, ["запись", "записи", "записей"]) + "</span></a>";
        }).join("") + "</div>" +
      "</div></section>" +

      '<div class="wrap"><div class="home-colophon"><span class="meta">Илья Верес</span><span class="meta">' + esc(SITE.meta.logline) + '</span><span class="meta"><a class="link-quiet" href="about.html">Об авторе</a> / <a class="link-quiet" href="book.html">О книге</a></span></div></div>' +

      seamBlock(SITE.seams.home);

    initMachine();

    var randomLink = main.querySelector("[data-random-chapter]");
    if (randomLink) {
      randomLink.addEventListener("click", function (event) {
        /* Каждый клик заново бросает кость; href остаётся рабочим для middle-click. */
        event.preventDefault();
        location.href = randomChapterUrl();
      });
    }

    document.title = "Соляной протокол. Библиотека автора";
  }

  /* Библиотека */

  function renderLibrary() {
    var works = SITE.works.map(function (work) {
      var link = "book.html?work=" + encodeURIComponent(work.id);
      return '<article class="work-card"><a class="work-cover" href="' + link + '" aria-label="Открыть: ' + esc(work.title) + '">' + U.cover(work.cover) + '</a><div class="work-body"><span class="eyebrow">' + esc(work.type) + " / " + esc(work.year) + "</span><h2>" + esc(work.title) + "</h2>" + (work.tagline ? '<p class="work-tagline">' + esc(work.tagline) + "</p>" : "") + "<p>" + esc(work.annotation) + '</p><div class="work-meta">' + badge(work.status) + '<span class="meta">' + esc(work.volume) + '</span></div><a class="link-arrow" href="' + link + '">Открыть запись</a></div></article>';
    }).join("");

    var archive = [
      { label: "Персонажи", href: "characters.html", count: SITE.characters.length, text: "Досье, портреты, связи" },
      { label: "Локации", href: "locations.html", count: SITE.locations.length, text: "Ярусы, дно, слой" },
      { label: "Организации", href: "corporations.html", count: SITE.corporations.length, text: "Корпорации, власть, коллективы" },
      { label: "Имплантаты", href: "implants.html", count: SITE.implants.length, text: "Нейро, оптика, тело" },
      { label: "Вооружение", href: "weapons.html", count: SITE.weapons.length, text: "Служебное и кустарное" }
    ];

    main.innerHTML = pageHead("Архив / библиотека", "Книги и материалы", "Роман, сборник, повесть и полевой справочник. Готовые тексты, черновики и материалы в наборе.", ["4 записи", "демонстрационные материалы"]) +
      '<section class="section--tight"><div class="wrap"><div class="library-grid">' + works + "</div></div></section>" +
      '<section class="section"><div class="wrap">' + sectionHead("01 / архив", "Материалы мира") +
        '<div class="index-list">' + archive.map(function (item, i) {
          return '<a class="index-row" href="' + item.href + '"><span class="n">' + pad(i + 1) + '</span><span class="t">' + esc(item.label) + '</span><span class="d">' + esc(item.text) + '</span><span class="m">' + item.count + " " + U.plural(item.count, ["запись", "записи", "записей"]) + "</span></a>";
        }).join("") + "</div></div></section>" +
      seamBlock(SITE.seams.library);

    document.title = "Библиотека / Соляной протокол";
  }

  /* Книга */

  function renderBook() {
    var workId = U.param("work", "sol");
    var work = SITE.works.find(function (item) { return item.id === workId; }) || SITE.works[0];
    if (work.id !== "sol") {
      renderWork(work);
      return;
    }
    var latest = latestPublishedChapter();

    var parts = SITE.parts.map(function (part) {
      var chapters = SITE.chapters.filter(function (chapter) { return chapter.part === Number(part.id.replace("part-", "")); });
      return '<div class="part-block"><div class="part-head"><h3>' + esc(part.title) + '</h3><span class="meta">' + esc(part.range) + "</span></div>" + (part.summary ? '<p class="part-note">' + esc(part.summary) + "</p>" : "") + '<div class="toc">' + chapters.map(tocItem).join("") + "</div></div>";
    }).join("");

    var facts = [
      ["Автор", SITE.meta.author],
      ["Год", SITE.meta.year],
      ["Объём", work.volume],
      ["Жанр", SITE.pitch.genre],
      ["Город", SITE.meta.city],
      ["Статус", work.status]
    ].map(function (row) { return "<tr><th>" + esc(row[0]) + "</th><td>" + esc(row[1]) + "</td></tr>"; }).join("");

    var excerpt = SITE.chapters[0].text ? paragraphs(SITE.chapters[0].text.split(/\n\s*\n/).slice(0, 3).join("\n\n")) : '<p class="meta">Полный текст доступен для глав 1-' + latest + '. Остальные главы открыты как фабулы.</p>';

    var documents = SITE.documents.map(function (doc) {
      return '<article class="document-card"><div class="document-meta"><span class="eyebrow">' + esc(doc.label) + '</span><span class="meta">' + esc(doc.date) + '</span></div><h3>' + esc(doc.title) + '</h3><p>' + esc(doc.text) + '</p><a class="link-quiet" href="' + U.chapterUrl(doc.chapter) + '">Глава ' + doc.chapter + "</a></article>";
    }).join("");

    main.innerHTML = pageHead("Роман / 2026", "Соляной протокол", SITE.meta.logline, [SITE.meta.author, work.status, "открыто 5 из 34 глав", "демонстрационный материал"]) +
      '<section class="section--tight"><div class="wrap book-hero"><div class="book-hero-cover">' + U.cover("sol") + "</div>" +
        '<div class="book-hero-body"><p class="eyebrow">рукопись</p><h2>Роман в трёх частях</h2><p class="lead">Город на дамбе, «Соль-7» и женщина, которая подписала собственный приговор.</p><p class="book-logline">' + esc(SITE.meta.logline) + '</p>' +
        '<div class="book-actions"><a class="link-arrow" href="chapter.html?n=1">Читать главу 1</a><a class="link-arrow" href="chapter.html?n=' + latest + '">Читать главу ' + latest + '</a><a class="link-arrow" href="#contents">Содержание</a><a class="link-arrow" href="library.html">Библиотека</a></div>' +
        continueReadingBlock() +
        '<div class="book-facts">' + [
          ["Автор", SITE.meta.author], ["Год", SITE.meta.year], ["План", "34 главы"], ["Части", "3"], ["Город", SITE.meta.city], ["Открыто", "главы 1-5 целиком, 6-10 фрагменты"]
        ].map(function (row) { return '<div class="book-fact"><span class="meta">' + esc(row[0]) + '</span><span class="book-fact-value">' + esc(row[1]) + "</span></div>"; }).join("") + "</div></div></div></section>" +
      '<section class="section--tight"><div class="wrap synopsis-teaser"><div><p class="eyebrow">короткий синопсис</p><div class="synopsis-short mt-16">' + paragraphs(SITE.meta.synopsis.short) + '</div></div><div class="synopsis-actions"><a class="link-arrow" href="chapter.html?n=1">Читать главу 1</a></div></div></section>' +
      '<section class="section"><div class="wrap">' + sectionHead("01 / аннотация", "О чём эта книга") +
        '<div class="card-grid card-grid--3">' + SITE.meta.blocks.map(function (block) { return infoCard(block.title, block.text); }).join("") + "</div>" +
        '<div class="mt-32"><p class="eyebrow">мир романа</p><div class="card-grid card-grid--3 mt-16">' + ["upper-tier", "wet-quarter", "glass-dam"].map(function (id) { var item = findLocation(id); return item ? locationCard(item) : ""; }).join("") + "</div></div></div></section>" +
      '<section class="section" id="contents"><div class="wrap">' + sectionHead("01 / содержание", "Три части / открыто 5 из 34") +
        '<div class="part-stack">' + parts + "</div>" +
        (latest < 34 ? '<p class="meta mt-24">Целиком открыты главы 1-' + latest + ', главы 6-10 показаны фрагментом, главы 11-34 хранятся в архиве.</p>' : "") +
        "</div></section>" +
      '<section class="section"><div class="wrap grid"><div class="book-edition"><p class="eyebrow">03 / рукопись</p><h2 class="mt-16">Данные рукописи</h2><table class="id-table mt-24">' + facts + '</table><p class="meta mt-24">Демонстрационная рукопись. Текст, имена и события вымышлены.</p></div>' +
        '<div class="book-excerpt"><p class="eyebrow">фрагмент</p><div class="excerpt mt-16">' + excerpt + '</div><div class="mt-24"><a class="link-arrow" href="chapter.html?n=1">Читать целиком</a></div></div></div></section>' +
      '<section class="section"><div class="wrap">' + sectionHead("04 / документы", "Бумажный след") +
        '<div class="document-grid">' + documents + "</div></div></section>" +
      seamBlock(SITE.seams.book);

    document.title = "Соляной протокол / Илья Верес";
  }

  function renderWork(work) {
    var link = work.id === "sol" ? "book.html" : "book.html?work=" + encodeURIComponent(work.id);
    main.innerHTML = pageHead(work.type + " / " + work.year, work.title, work.annotation, [SITE.meta.author, work.status, work.volume, "демонстрационный материал"]) +
      '<section class="section--tight"><div class="wrap book-hero"><div class="book-hero-cover">' + U.cover(work.cover) + "</div>" +
        '<div class="book-hero-body"><p class="eyebrow">запись</p><h2>' + esc(work.type) + " / " + esc(work.year) + "</h2><p class=\"lead\">" + esc(work.annotation) + "</p>" +
        '<div class="book-actions"><a class="link-arrow" href="library.html">В библиотеку</a>' + (work.id === "sol" ? '<a class="link-arrow" href="chapter.html?n=1">Читать главу 1</a>' : '<a class="link-arrow" href="book.html">Соляной протокол</a>') + "</div>" +
        '<div class="book-facts"><div class="book-fact"><span class="meta">Автор</span><span class="book-fact-value">' + esc(SITE.meta.author) + '</span></div><div class="book-fact"><span class="meta">Статус</span><span class="book-fact-value">' + esc(work.status) + '</span></div><div class="book-fact"><span class="meta">Объём</span><span class="book-fact-value">' + esc(work.volume) + '</span></div><div class="book-fact"><span class="meta">Год</span><span class="book-fact-value">' + esc(work.year) + "</span></div></div></div></div></section>" +
      '<section class="section"><div class="wrap"><div class="note"><div><p class="eyebrow">примечание</p><p class="meta mt-16">' + esc(work.status) + "</p></div><div class=\"note-body\"><p>Полный текст этой записи в демонстрационном архиве не опубликован. Запись содержит аннотацию, данные рукописи и обложку. Основной роман «Соляной протокол» доступен в разделе «Главы».</p><div class=\"mt-24\"><a class=\"link-arrow\" href=\"" + link + "\">Открыть запись</a></div></div></div></div></section>" +
      seamBlock(SITE.seams.book);

    document.title = work.title + " / Соляной протокол";
  }

  /* Глава */

  function renderChapter() {
    var n = Number(document.body.dataset.n || U.param("n", "1"));
    var chapter = findChapter(n);
    if (!chapter) {
      notFound("Такой главы в архиве нет. В романе 34 главы.");
      return;
    }
    var part = SITE.parts[chapter.part - 1];
    document.body.dataset.part = String(chapter.part);
    if (window.SolSound && window.SolSound.setTrack) {
      if (chapter.part === 2) {
        window.SolSound.setTrack("machines", "hum-low");
        if (window.SolSound.preloadTrack) window.SolSound.preloadTrack("rain-heavy");
      } else if (chapter.part === 3) window.SolSound.setTrack("rain-heavy", "drone");
      else window.SolSound.setTrack("rain-heavy", "none");
    }
    var text = chapter.text;
    var prev = findChapter(n - 1);
    var next = findChapter(n + 1);
    var notes = chapterNotes(chapter);
    var state = accessState(chapter);
    var full = !!text && state === "full";
    var latest = latestPublishedChapter();
    var beats = chapter.beats && chapter.beats.length
      ? '<div class="stub-beats"><p class="eyebrow">фабула</p><ol class="beats">' + chapter.beats.map(function (beat) { return "<li><p>" + esc(beat) + "</p></li>"; }).join("") + "</ol></div>"
      : "";
    var beatsItems = chapter.beats && chapter.beats.length
      ? chapter.beats.map(function (beat) { return "<li><p>" + esc(beat) + "</p></li>"; }).join("")
      : "";
    var body = full
      ? '<div class="reader-text" id="reader-text">' + paragraphs(text) + "</div>"
      : state === "preview"
        ? '<div class="reader-text" id="reader-text">' + paragraphs(String(text || "").split(/\n\s*\n/).slice(0, 3).join("\n\n")) + "</div>" +
          '<div class="archive-curtain"><p class="eyebrow">архив</p><p class="lead">Фрагмент главы. Полный текст хранится в архиве и открывается по мере публикации.</p><div class="actions"><a class="link-arrow" href="book.html#contents">К содержанию</a></div></div>'
        : '<div class="empty"><h3>' + (state === "closed" ? "Глава в архиве" : "Глава в работе") + "</h3><p>" + esc(chapter.synopsis || "Синопсис пока не написан.") + "</p>" + beats + '<p class="meta mt-16">' + (state === "closed" ? "Полный текст открыт для глав 1-" + latest + ". Остальные главы хранятся в архиве и открываются по мере публикации." : "Полный текст доступен для глав 1-" + latest + ". Остальные главы открыты как фабулы с опорными точками сюжета.") + "</p>" + '<div class="actions"><a class="link-arrow" href="chapter.html?n=1">Глава 1</a><a class="link-arrow" href="chapter.html?n=' + latest + '">Глава ' + latest + '</a><a class="link-arrow" href="book.html#contents">К содержанию</a></div></div>';

    main.innerHTML = '<header class="reader-head"><div class="wrap"><p class="chapter-no">' + esc(part.title) + " / глава " + chapter.n + '</p><h1>' + esc(chapter.title) + '</h1><p class="meta">' + esc(accessLabel(state)) + " / " + (full ? textWords(text) + " слов / " + readingTime(text) + " мин" : state === "preview" ? "фрагмент / всего " + textWords(text) + " слов" : "фабула") + " / POV " + esc(chapter.pov) + " / День " + esc(chapter.day) + " / демонстрационный текст</p></div></header>" +
      '<div class="wrap"><div class="reader-tools"><div class="tool-field"><label>Шрифт</label><button type="button" class="font-step" data-font="-1" aria-label="Уменьшить шрифт">A-</button><button type="button" class="font-step" data-font="1" aria-label="Увеличить шрифт">A+</button></div><div class="tool-field"><label>Текст</label><span class="mono">' + (full ? "полный" : state === "preview" ? "фрагмент" : state === "closed" ? "в архиве" : "фабула") + '</span></div><div class="tool-field"><label>Прогресс</label><span class="mono" id="reader-progress-label">0%</span></div>' +
      // '<button type="button" class="filter-toggle" data-print>Печать</button>' +
      (full ? '<button type="button" class="filter-toggle voice-btn" data-voice-audio="' + chapter.n + '" aria-pressed="false" hidden title="Аудиозапись главы">Слушать главу</button>' + chapterVoiceButton(chapter.n) : "") +
      '<div class="toolbar-spacer"></div><a class="link-quiet" href="book.html#contents">К содержанию</a></div>' +
      '</div><div class="reader-progress" aria-hidden="true"><span id="reader-progress-bar"></span></div>' +
      '<div class="wrap reader-layout"><div>' + body + '<nav class="reader-nav">' + (prev ? '<a class="link-arrow" href="' + U.chapterUrl(prev.n) + '">' + pad(prev.n) + " / " + esc(prev.title) + "</a>" : "<span></span>") + (next ? '<a class="link-arrow" href="' + U.chapterUrl(next.n) + '">' + pad(next.n) + " / " + esc(next.title) + "</a>" : "<span></span>") + "</nav></div>" +
      '<aside class="reader-notes"><p class="eyebrow">пометки</p>' + (notes.length ? notes.map(function (note) { return '<div class="note-item"><span class="note-no">' + esc(note.type) + '</span><p><a class="link" href="' + note.href + '">' + esc(note.title) + "</a></p></div>"; }).join("") : '<p class="meta mt-16">К этой главе нет отдельных пометок.</p>') + (beatsItems ? '<div class="reader-beats"><p class="eyebrow">фабула</p><ol class="beats">' + beatsItems + "</ol></div>" : "") + '<p class="seam">' + esc(chapter.seam || SITE.seams.book) + "</p></aside></div>" +
      seamBlock(SITE.seams.book);

    var voiceAudioBtn = document.querySelector("[data-voice-audio]");
    if (voiceAudioBtn && window.SolSound && window.SolSound.initVoiceButton) window.SolSound.initVoiceButton(voiceAudioBtn);

    var chapterTitle = "Глава " + chapter.n + ". " + chapter.title + " / Соляной протокол";
    var chapterUrl = document.body.dataset.n
      ? "https://darkdaro.github.io/DaroSite/chapter/" + pad(chapter.n) + ".html"
      : "https://darkdaro.github.io/DaroSite/chapter.html?n=" + chapter.n;
    var chapterDescription = String(chapter.synopsis || SITE.meta.logline || "").replace(/\s+/g, " ").trim().slice(0, 220);
    document.title = chapterTitle;
    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute("href", chapterUrl);
    [["property", "og:url", chapterUrl], ["property", "og:title", chapterTitle], ["property", "og:description", chapterDescription], ["name", "twitter:title", chapterTitle], ["name", "twitter:description", chapterDescription]].forEach(function (item) {
      var node = document.querySelector("meta[" + item[0] + '="' + item[1] + '"]');
      if (node) node.setAttribute("content", item[2]);
    });
    var oldSchema = document.getElementById("chapter-schema");
    if (oldSchema) oldSchema.remove();
    var chapterSchema = document.createElement("script");
    chapterSchema.type = "application/ld+json";
    chapterSchema.id = "chapter-schema";
    chapterSchema.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: chapterTitle,
      description: chapterDescription,
      url: chapterUrl,
      mainEntityOfPage: chapterUrl,
      inLanguage: "ru",
      author: { "@type": "Person", name: SITE.meta.author || "Илья Верес" },
      isPartOf: { "@type": "Book", name: SITE.meta.title || "Соляной протокол", url: "https://darkdaro.github.io/DaroSite/book.html" },
      position: chapter.n,
      wordCount: textWords(text),
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Книга", item: "https://darkdaro.github.io/DaroSite/book.html" },
          { "@type": "ListItem", position: 2, name: "Часть " + chapter.part, item: "https://darkdaro.github.io/DaroSite/book.html#contents" },
          { "@type": "ListItem", position: 3, name: "Глава " + chapter.n + ". " + chapter.title }
        ]
      },
      isAccessibleForFree: state === "full" ? "true" : "false"
    });
    document.head.appendChild(chapterSchema);

    var size = 19;
    try {
      var stored = Number(window.localStorage.getItem("sol-reader-size"));
      if (stored >= 17 && stored <= 23) size = stored;
    } catch (error) { /* без хранилища */ }
    function setSize(value) {
      size = Math.max(17, Math.min(23, value));
      var reader = document.getElementById("reader-text");
      if (reader) reader.style.fontSize = size + "px";
      try { window.localStorage.setItem("sol-reader-size", String(size)); } catch (error) { /* без хранилища */ }
    }
    setSize(size);
    main.querySelectorAll("[data-font]").forEach(function (button) {
      button.addEventListener("click", function () { setSize(size + Number(button.dataset.font)); });
    });
    // var printButton = main.querySelector("[data-print]");
    // if (printButton) printButton.addEventListener("click", function () { window.print(); });

    var bar = document.getElementById("reader-progress-bar");
    var progressLabel = document.getElementById("reader-progress-label");
    var saveTimer = null;
    var positionRestored = false;

    function percentValue() {
      var height = document.documentElement.scrollHeight - window.innerHeight;
      return height > 0 ? Math.min(100, Math.max(0, (window.scrollY / height) * 100)) : 0;
    }

    function progress() {
      var value = percentValue();
      if (bar) bar.style.width = value + "%";
      if (progressLabel) progressLabel.textContent = Math.round(value) + "%";
    }

    function savePosition() {
      if (!positionRestored) return;
      try {
        var value = Math.round(percentValue());
        var position = { scroll: window.scrollY, percent: value, updated: Date.now() };
        window.localStorage.setItem("sol-reader-pos-" + chapter.n, JSON.stringify(position));
        window.localStorage.setItem("sol-reader-last", JSON.stringify({
          n: chapter.n,
          title: chapter.title,
          scroll: window.scrollY,
          percent: value,
          updated: Date.now()
        }));
      } catch (error) { /* без хранилища */ }
    }

    function applySavedPosition() {
      try {
        var raw = window.localStorage.getItem("sol-reader-pos-" + chapter.n);
        if (!raw) return;
        var position = JSON.parse(raw);
        if (!position || typeof position.scroll !== "number") return;
        var max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo(0, Math.min(Math.max(0, position.scroll), max));
      } catch (error) { /* без хранилища */ }
    }

    function onReaderScroll() {
      progress();
      if (!positionRestored) return;
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(savePosition, 250);
    }

    applySavedPosition();
    positionRestored = true;
    progress();
    window.addEventListener("load", function () {
      if (window.scrollY < 4) applySavedPosition();
    }, { once: true });
    window.addEventListener("scroll", onReaderScroll, { passive: true });
    window.addEventListener("beforeunload", savePosition);
  }

  /* Мир */

  /* Издателям: витрина рукописи. Сам документ питча остаётся закрытым. */
  function renderPublishers() {
    var facts = [
      ["Статус", SITE.pitch.status],
      ["Объём", SITE.pitch.volume],
      ["Жанр", SITE.pitch.genre],
      ["Аудитория", SITE.pitch.audience],
      ["Части", "3 / главы 1-11, 12-23, 24-34"],
      ["Дни действия", "семь дней Кассия"],
      ["POV", SITE.meta.pov || "одна точка зрения"]
    ];
    var themes = (SITE.pitch.themes || []).map(function (item) {
      return '<div class="book-fact"><span class="meta">тема</span><span class="book-fact-value">' + esc(item) + "</span></div>";
    }).join("");

    main.innerHTML = pageHead("Рукопись / по запросу", "Издателям", "«Соляной протокол» окончен: 34 главы, три части, текст написан до финала. Открытые главы читаются на сайте, полная рукопись передаётся по запросу.", [SITE.meta.author, SITE.pitch.genre.split(",")[0], "2026"]) +
      '<section class="section--tight"><div class="wrap note">' +
        '<div><p class="eyebrow">рукопись</p><h2 class="mt-16">Окончена целиком</h2><p class="meta mt-16">' + esc(SITE.pitch.status) + "</p></div>" +
        '<div class="note-body"><p>Роман публикуется по журнальной модели: на сайте целиком открыты главы 1-5, главы 6-10 показаны фрагментом, главы 11-34 хранятся в архиве. Это ритм публикации, а не объём текста: рукопись написана от первой главы до последней.</p>' +
        '<p>Для издателя это значит, что текст можно прочитать целиком уже сейчас: открытые главы дают представление о голосе и темпе, полный документ передаётся по запросу отдельным файлом с синопсисом по частям.</p>' +
        '<div class="book-facts mt-24">' + facts.slice(0, 3).map(function (row) { return '<div class="book-fact"><span class="meta">' + esc(row[0]) + '</span><span class="book-fact-value">' + esc(row[1]) + "</span></div>"; }).join("") + "</div>" +
        '<div class="mt-24"><a class="link-arrow" href="chapter.html?n=1">Начать с главы 1</a><a class="link-arrow" href="book.html">Данные рукописи</a></div></div>' +
      "</div></section>" +
      '<section class="section"><div class="wrap">' + sectionHead("01 / паспорт", "Формальные данные") +
        '<table class="id-table">' + facts.slice(3).map(function (row) { return "<tr><th>" + esc(row[0]) + "</th><td>" + esc(row[1]) + "</td></tr>"; }).join("") + "</table>" +
        '<div class="mt-32"><p class="eyebrow">темы</p><div class="book-facts mt-16">' + themes + "</div></div></div></section>" +
      '<section class="section"><div class="wrap note">' +
        '<div><p class="eyebrow">запрос</p><h2 class="mt-16">Как получить рукопись</h2></div>' +
        '<div class="note-body"><p>Напишите автору: коротко о себе, издании или агентстве и ожидаемых сроках чтения. В ответ уходит полная рукопись одним файлом (docx) вместе с синопсисом по частям и данными о персонажах.</p>' +
        '<p class="meta mt-8">Материалы сайта свободны для ознакомления. Цитирование открытых глав с указанием автора и ссылкой на архив.</p></div>' +
      "</div></section>" +
      seamBlock(SITE.seams.about);
    document.title = "Издателям / Соляной протокол";
  }

  /* Словарь: отдельная страница (раньше термины жили внутри world.html). */
  function renderGlossaryPage() {
    var letters = {};
    SITE.glossary.forEach(function (item, i) {
      var letter = String(item.term).charAt(0).toUpperCase();
      (letters[letter] = letters[letter] || []).push({ item: item, index: i + 1 });
    });
    var sortedLetters = Object.keys(letters).sort(function (a, b) { return a.localeCompare(b, "ru"); });
    var letterBar = '<nav class="glossary-letters" aria-label="Быстрый переход по буквам">' + sortedLetters.map(function (letter) {
      return '<a href="#letter-' + letter + '">' + letter + "<span>" + letters[letter].length + "</span></a>";
    }).join("") + "</nav>";
    var groups = sortedLetters.map(function (letter) {
      return '<div class="part-block" id="letter-' + letter + '"><div class="part-head"><h3>' + esc(letter) + '</h3><span class="meta">' + letters[letter].length + " " + U.plural(letters[letter].length, ["термин", "термина", "терминов"]) + "</span></div>" +
        '<div class="glossary">' + letters[letter].map(function (entry, li) {
          var item = entry.item;
          var found = findEntity(item.link);
          return '<article class="glossary-item" id="term-' + entry.index + '"><span class="meta">' + pad(li + 1) + '</span><div><h3>' + esc(item.term) + '</h3><p>' + esc(item.text) + "</p>" +
            (found ? '<a class="link-quiet" href="' + U.dossierUrl(item.link) + '">' + esc(found.item.name) + "</a>" : "") +
            (item.chapters && item.chapters.length ? '<a class="link-quiet" href="' + U.chapterUrl(item.chapters[0]) + '">Глава ' + item.chapters[0] + "</a>" : "") + "</div></article>";
        }).join("") + "</div></div>";
    }).join("");

    main.innerHTML = pageHead("Мир / словарь", "Соляные термины", "Все понятия архива: слои города, Полотно, служебные термины «Тихого Света».", [SITE.glossary.length + " терминов", "ссылки на досье и главы"]) +
      '<section class="section--tight"><div class="wrap">' +
        '<div class="world-cats"><a class="world-cat" href="world.html"><span class="num">01</span><h3>Разрез Кассия</h3><span class="meta">слои города и обзор</span></a>' +
        '<a class="world-cat" href="timeline.html"><span class="num">02</span><h3>Хронология</h3><span class="meta">события по дням</span></a>' +
        '<a class="world-cat" href="map.html"><span class="num">03</span><h3>Карта</h3><span class="meta">интерактивная схема</span></a></div>' +
      "</div></section>" +
      '<section class="section" id="terms"><div class="wrap">' + sectionHead("00 / словарь", "Термины по алфавиту") + letterBar + groups + "</div></section>" +
      seamBlock(SITE.seams.world);
    document.title = "Словарь / Соляной протокол";
  }

  /* Хронология: отдельная страница (раньше лента жила внутри world.html). */
  function renderTimelinePage() {
    var timeline = SITE.timeline.map(function (item) {
      return '<article class="timeline-item"><span class="meta">' + esc(item.day) + (item.date ? " / " + esc(item.date) : "") + '</span><div><h3>' + esc(item.title) + '</h3><p>' + esc(item.text) + "</p>" +
        (item.chapter ? '<a class="link-quiet" href="' + U.chapterUrl(item.chapter) + '">Глава ' + item.chapter + "</a>" : "") + "</div></article>";
    }).join("");

    main.innerHTML = pageHead("Мир / хронология", "Разрез Кассия по дням", "События романа в служебной ленте архива: от первого дождя по расписанию до точки впрыска 34.", [SITE.timeline.length + " записей", "семь дней"]) +
      '<section class="section--tight"><div class="wrap">' +
        '<div class="world-cats"><a class="world-cat" href="world.html"><span class="num">01</span><h3>Разрез Кассия</h3><span class="meta">слои города и обзор</span></a>' +
        '<a class="world-cat" href="glossary.html"><span class="num">02</span><h3>Словарь</h3><span class="meta">соляные термины</span></a>' +
        '<a class="world-cat" href="map.html"><span class="num">03</span><h3>Карта</h3><span class="meta">интерактивная схема</span></a></div>' +
      "</div></section>" +
      '<section class="section" id="days"><div class="wrap">' + sectionHead("00 / хронология", "Лента архива") +
        '<div class="timeline">' + timeline + "</div></div></section>" +
      seamBlock(SITE.seams.world);
    document.title = "Хронология / Соляной протокол";
  }

  function renderWorld() {
    var cats = [
      { label: "Персонажи", href: "characters.html", count: SITE.characters.length, num: "01", note: "досье и портреты" },
      { label: "Локации", href: "locations.html", count: SITE.locations.length, num: "02", note: "ярусы, дно, слой" },
      { label: "Организации", href: "corporations.html", count: SITE.corporations.length, num: "03", note: "корпорации и коллективы" },
      { label: "Имплантаты", href: "implants.html", count: SITE.implants.length, num: "04", note: "нейро, оптика, тело" },
      { label: "Вооружение", href: "weapons.html", count: SITE.weapons.length, num: "05", note: "служебное и кустарное" }
    ];
    var featured = ["upper-tier", "wet-quarter", "station-zero"].map(findLocation).filter(Boolean);
    var crossList = ["upper-tier", "wet-quarter", "station-zero", "glass-dam", "weave"].map(function (id) {
      var location = findLocation(id);
      if (!location) return "";
      return '<a href="' + U.dossierUrl(id) + '"><span>' + esc(location.name) + '</span><span class="meta">' + esc(location.tier) + "</span></a>";
    }).join("");
    var worldBlocks = SITE.world.blocks.map(function (block) {
      var found = findEntity(block.link);
      return '<a class="world-primer-card" href="' + (found ? entityUrl(block.link) : "world.html") + '"><span class="eyebrow">' + esc(found ? entityKindLabel(found.kind) : "Мир") + '</span><h3>' + esc(block.title) + '</h3><p>' + esc(block.text) + '</p><span class="meta">' + (found ? esc(found.item.name) : "Кассий") + "</span></a>";
    }).join("");
    var worldRules = SITE.world.rules.map(function (rule, i) {
      return '<li><span class="num">' + pad(i + 1) + '</span><p>' + esc(rule) + "</p></li>";
    }).join("");

    main.innerHTML = pageHead("Мир / Кассий", "Разрез города", SITE.world.intro, ["5 ярусов", "10 локаций", "7 организаций"]) +
      '<section class="section--tight"><div class="wrap">' + sectionHead("00 / обзор", "Как устроен Кассий") +
        '<div class="world-primer">' + worldBlocks + "</div>" +
        '<div class="world-rules"><p class="eyebrow">правила мира</p><ol class="world-rule-list">' + worldRules + "</ol></div></div></section>" +
      '<section class="section--tight"><div class="wrap"><div class="cross-section">' +
        '<svg viewBox="0 0 1200 560" role="img" aria-label="Схематический разрез Кассия: море, дамба, верхний ярус, мокрый квартал, станция Ноль и слой Полотна">' +
          '<defs>' +
            '<pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8 8 0" stroke="rgba(79,232,255,.08)" stroke-width="1"/></pattern>' +
            '<pattern id="windows" width="18" height="20" patternUnits="userSpaceOnUse"><rect x="3" y="4" width="4" height="3" fill="rgba(79,232,255,.38)"/><rect x="11" y="13" width="3" height="2" fill="rgba(255,61,154,.42)"/></pattern>' +
            '<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#081b2a"/><stop offset="1" stop-color="#02040a"/></linearGradient>' +
            '<linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#07131f"/><stop offset=".55" stop-color="#040810"/><stop offset="1" stop-color="#130716"/></linearGradient>' +
          '</defs>' +
          '<rect width="1200" height="560" fill="url(#sky)"/>' +
          '<rect y="300" width="1200" height="260" fill="url(#sea)"/>' +
          '<path d="M0 300H1200" stroke="rgba(79,232,255,.42)" stroke-width="1"/>' +
          '<path d="M0 520 H1200" stroke="rgba(79,232,255,.1)"/>' +
          '<path d="M120 300 L132 145 L168 145 L182 300" fill="#07131f" stroke="rgba(255,61,154,.72)"/>' +
          '<path d="M126 300 L136 150 L164 150 L176 300" fill="none" stroke="rgba(79,232,255,.28)"/>' +
          '<path d="M132 145 L150 120 L168 145" fill="none" stroke="rgba(255,61,154,.72)"/>' +
          '<rect x="220" y="120" width="70" height="180" fill="#08131f" stroke="rgba(79,232,255,.24)"/><rect x="300" y="80" width="54" height="220" fill="#08131f" stroke="rgba(79,232,255,.24)"/><rect x="366" y="150" width="86" height="150" fill="#08131f" stroke="rgba(79,232,255,.24)"/>' +
          '<rect x="470" y="190" width="64" height="110" fill="#08131f" stroke="rgba(79,232,255,.2)"/><rect x="548" y="230" width="70" height="70" fill="#08131f" stroke="rgba(79,232,255,.2)"/>' +
          '<rect x="640" y="225" width="42" height="75" fill="#08131f" stroke="rgba(79,232,255,.18)"/><rect x="696" y="210" width="52" height="90" fill="#08131f" stroke="rgba(79,232,255,.18)"/><rect x="762" y="238" width="36" height="62" fill="#08131f" stroke="rgba(79,232,255,.18)"/><rect x="812" y="252" width="46" height="48" fill="#08131f" stroke="rgba(79,232,255,.18)"/>' +
          '<g fill="url(#windows)" opacity=".9"><rect x="220" y="120" width="70" height="180"/><rect x="300" y="80" width="54" height="220"/><rect x="366" y="150" width="86" height="150"/><rect x="470" y="190" width="64" height="110"/><rect x="548" y="230" width="70" height="70"/><rect x="640" y="225" width="42" height="75"/><rect x="696" y="210" width="52" height="90"/><rect x="762" y="238" width="36" height="62"/><rect x="812" y="252" width="46" height="48"/></g>' +
          '<path d="M200 300 H1040" stroke="rgba(79,232,255,.3)"/><path d="M200 300 V520 H1040 V300" fill="none" stroke="rgba(79,232,255,.18)"/>' +
          '<path d="M260 380 H980 M260 450 H980" stroke="rgba(79,232,255,.12)"/>' +
          '<rect x="260" y="380" width="720" height="140" fill="url(#hatch)" opacity=".72"/>' +
          '<rect x="300" y="400" width="640" height="18" fill="rgba(255,61,154,.06)"/>' +
          '<path d="M0 54 H1200" class="cs-dash"/><text x="24" y="44" class="cs-label cs-label--amber">ПОЛОТНО / СЛОЙ 2</text>' +
          '<path d="M150 145 H70 V110 H24" class="cs-line"/><a href="dossier.html?id=upper-tier"><text x="24" y="106" class="cs-label">ВЕРХНИЙ ЯРУС</text></a>' +
          '<path d="M560 250 H1040 V270" class="cs-line"/><a href="dossier.html?id=wet-quarter"><text x="1046" y="274" class="cs-label">МОКРЫЙ КВАРТАЛ</text></a>' +
          '<path d="M760 430 H1040 V470" class="cs-line"/><a href="dossier.html?id=station-zero"><text x="1046" y="474" class="cs-label">СТАНЦИЯ «НОЛЬ»</text></a>' +
          '<path d="M182 260 H70 V340 H24" class="cs-line"/><a href="dossier.html?id=glass-dam"><text x="24" y="344" class="cs-label">СТЕКЛЯННАЯ ДАМБА</text></a>' +
          '<a href="dossier.html?id=weave"><text x="24" y="520" class="cs-label">ПОЛОТНО / НЕОН</text></a><text x="980" y="520" class="cs-label cs-label--amber">КАРАНТИН Z-9</text>' +
        "</svg></div>" +
        '<div class="cross-list" aria-label="Локации на разрезе города">' + crossList + "</div>" +
        '<div class="mt-24"><a class="link-arrow" href="map.html">Открыть интерактивную карту</a></div>' +
        '<p class="meta mt-16">Схема не в масштабе. Пять слоёв: море, дамба, верхний ярус, нижний город и Полотно.</p></div></section>' +
      '<section class="section"><div class="wrap">' + sectionHead("01 / каталоги", "Что описано в архиве") +
        '<div class="world-cats">' + cats.map(function (item) {
          return '<a class="world-cat" href="' + item.href + '"><span class="num">' + item.num + '</span><h3>' + esc(item.label) + '</h3><span class="meta">' + item.count + " " + U.plural(item.count, ["запись", "записи", "записей"]) + " / " + esc(item.note) + "</span></a>";
        }).join("") + "</div></div></section>" +
      '<section class="section"><div class="wrap">' + sectionHead("02 / места", "Три входа") +
        '<div class="card-grid card-grid--3">' + featured.map(locationCard).join("") + "</div></div></section>" +
      '<section class="section"><div class="wrap">' + sectionHead("03 / ленты", "Хронология и словарь") +
        '<div class="world-cats"><a class="world-cat" href="timeline.html"><span class="num">01</span><h3>Хронология</h3><span class="meta">' + SITE.timeline.length + " " + U.plural(SITE.timeline.length, ["запись", "записи", "записей"]) + " / события по дням</span></a>" +
        '<a class="world-cat" href="glossary.html"><span class="num">02</span><h3>Словарь</h3><span class="meta">' + SITE.glossary.length + " " + U.plural(SITE.glossary.length, ["термин", "термина", "терминов"]) + " / по алфавиту</span></a>" +
        '<a class="world-cat" href="map.html"><span class="num">03</span><h3>Карта</h3><span class="meta">интерактивная схема ярусов</span></a></div></div></section>' +
      '<section class="section"><div class="wrap">' + sectionHead("04 / пластины", "Контактный лист") +
        '<div class="gallery-grid">' + ["g01", "g05", "g08", "g09"].map(function (id) {
          var item = SITE.gallery.find(function (entry) { return entry.id === id; });
          return item ? galleryFigure(item, { link: "gallery.html#" + item.id }) : "";
        }).join("") + "</div>" +
        '<div class="mt-24"><a class="link-arrow" href="gallery.html">Все пластины архива</a></div></div></section>' +
      seamBlock(SITE.seams.world);

    document.title = "Мир Кассия / Соляной протокол";
  }

  /* Персонажи */

  function renderCharacters() {
    var groups = [
      { id: "all", label: "Все" },
      { id: "main", label: "Основные" },
      { id: "secondary", label: "Второстепенные" },
      { id: "outside", label: "Вне системы" }
    ];
    var state = { group: "all", query: "", view: "grid", sort: "name" };
    var counts = { all: SITE.characters.length, main: 0, secondary: 0, outside: 0 };
    SITE.characters.forEach(function (item) { counts[item.group] += 1; });
    var portraits = SITE.characters.filter(function (item) { return item.portrait; }).length;
    var total = SITE.characters.length;

    main.innerHTML = pageHead("Мир / персонажи", "Досье", total + " человек, которые знают слишком много. Часть лиц открыта, часть не фиксируется.", [total + " досье", portraits + " " + U.plural(portraits, ["открытый портрет", "открытых портрета", "открытых портретов"]), "демонстрационные лица"]) +
      '<div class="wrap mt-16"><a class="link-arrow" href="graph.html">Граф связей</a></div>' +
      '<div class="toolbar"><div class="wrap"><div class="toolbar-row toolbar-row--characters"><div class="tabs" role="tablist" aria-label="Группы персонажей">' + groups.map(function (group) {
        return '<button class="tab" type="button" role="tab" data-group="' + group.id + '" aria-selected="' + (group.id === "all" ? "true" : "false") + '">' + esc(group.label) + '<span class="count">' + counts[group.id] + "</span></button>";
      }).join("") + '</div><div class="toolbar-spacer"></div><div class="tool-field"><label for="char-query">Поиск</label><input id="char-query" type="search" placeholder="имя, роль" autocomplete="off"></div><div class="tool-field"><label for="char-sort">Сортировка</label><select id="char-sort"><option value="name">по имени</option><option value="role">по роли</option><option value="chapter">по главе</option></select></div><div class="view-toggle" role="group" aria-label="Вид каталога"><button type="button" data-view="grid" aria-pressed="true">Сетка</button><button type="button" data-view="list" aria-pressed="false">Список</button></div></div></div></div>' +
      '<section class="section--tight"><div class="wrap"><div class="result-line"><p class="meta" id="char-count"></p><p class="meta">портреты: демонстрационные</p></div><div id="char-results"></div></div></section>' +
      seamBlock(SITE.seams.characters);

    var results = document.getElementById("char-results");
    var count = document.getElementById("char-count");
    var query = document.getElementById("char-query");
    var sort = document.getElementById("char-sort");

    function filtered() {
      var q = norm(state.query);
      return SITE.characters.filter(function (item) {
        if (state.group !== "all" && item.group !== state.group) return false;
        if (!q) return true;
        return norm([item.name, item.role, item.faction, item.aliases, (item.tags || []).join(" ")].join(" ")).indexOf(q) !== -1;
      }).sort(function (a, b) {
        if (state.sort === "role") return a.role.localeCompare(b.role, "ru");
        if (state.sort === "chapter") return a.firstChapter - b.firstChapter;
        return byName(a, b);
      });
    }

    function apply() {
      var list = filtered();
      count.textContent = list.length + " " + U.plural(list.length, ["досье", "досье", "досье"]);
      if (!list.length) {
        results.innerHTML = '<div class="empty"><h3>Никого не нашли</h3><p>В этом фильтре нет персонажей. Сбросьте запрос или выберите другую группу.</p><div class="actions"><button class="link-arrow" type="button" data-reset>Сбросить</button></div></div>';
        var reset = results.querySelector("[data-reset]");
        if (reset) reset.addEventListener("click", function () { state.group = "all"; state.query = ""; query.value = ""; updateTabs(); apply(); });
        return;
      }
      results.innerHTML = state.view === "grid"
        ? '<div class="card-grid">' + list.map(characterCard).join("") + "</div>"
        : '<div class="index-list">' + list.map(characterRow).join("") + "</div>";
    }

    function updateTabs() {
      main.querySelectorAll("[data-group]").forEach(function (button) {
        button.setAttribute("aria-selected", button.dataset.group === state.group ? "true" : "false");
      });
    }

    main.querySelectorAll("[data-group]").forEach(function (button) {
      button.addEventListener("click", function () { state.group = button.dataset.group; updateTabs(); apply(); });
    });
    main.querySelectorAll("[data-view]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.view = button.dataset.view;
        main.querySelectorAll("[data-view]").forEach(function (item) { item.setAttribute("aria-pressed", item === button ? "true" : "false"); });
        apply();
      });
    });
    query.addEventListener("input", function () { state.query = query.value; apply(); });
    sort.addEventListener("change", function () { state.sort = sort.value; apply(); });
    apply();
    document.title = "Персонажи / Соляной протокол";
  }

  /* Локации */

  function renderLocations() {
    var groups = [{ id: "all", label: "Все" }, { id: "tier", label: "Ярусы" }, { id: "bottom", label: "Дно" }, { id: "layer", label: "Слой" }];
    var state = { group: "all", query: "", control: "all", access: "all", sort: "tier" };
    var controls = unique(SITE.locations.map(function (item) { return item.control; }));
    var access = unique(SITE.locations.map(function (item) { return item.access; }));
    var counts = { all: SITE.locations.length, tier: 0, bottom: 0, layer: 0 };
    var compact = window.matchMedia("(max-width: 900px)").matches;
    SITE.locations.forEach(function (item) { counts[item.group] += 1; });

    main.innerHTML = pageHead("Мир / локации", "Места", "Кассий делится на ярусы, дно и слой. В каждом месте своя вода, свой допуск и своя версия того, что здесь произошло.", ["10 локаций", "3 группы", "фильтры по контролю"]) +
      '<div class="toolbar"><div class="wrap"><div class="toolbar-row toolbar-row--locations"><div class="tabs" role="tablist" aria-label="Группы локаций">' + groups.map(function (group) {
        return '<button class="tab" type="button" role="tab" data-group="' + group.id + '" aria-selected="' + (group.id === "all" ? "true" : "false") + '">' + esc(group.label) + '<span class="count">' + counts[group.id] + "</span></button>";
      }).join("") + '</div><div class="toolbar-spacer"></div><div class="tool-field"><label for="loc-query">Поиск</label><input id="loc-query" type="search" placeholder="место, контроль" autocomplete="off"></div><div class="tool-field"><label for="loc-sort">Сортировка</label><select id="loc-sort"><option value="tier">по типу</option><option value="name">по имени</option><option value="chapter">по главе</option></select></div><button class="filter-toggle" type="button" data-filter-toggle aria-expanded="' + (compact ? "false" : "true") + '"><span class="dot"></span>Фильтры</button></div>' +
      '<div class="filter-panel" data-open="' + (compact ? "false" : "true") + '" data-filter-panel><div class="filter-group"><p class="meta">Контроль</p><div class="chips"><button class="chip" type="button" data-filter="control" data-value="all" aria-pressed="true">все</button>' + controls.map(function (value) { return '<button class="chip" type="button" data-filter="control" data-value="' + esc(value) + '" aria-pressed="false">' + esc(value) + "</button>"; }).join("") + '</div></div><div class="filter-group"><p class="meta">Доступ</p><div class="chips"><button class="chip" type="button" data-filter="access" data-value="all" aria-pressed="true">все</button>' + access.map(function (value) { return '<button class="chip" type="button" data-filter="access" data-value="' + esc(value) + '" aria-pressed="false">' + esc(value) + "</button>"; }).join("") + '</div></div><div class="filter-actions"><button type="button" data-reset>Сбросить</button></div></div></div></div>' +
      '<section class="section--tight"><div class="wrap"><div class="result-line"><p class="meta" id="loc-count"></p><p class="meta">фильтры сохраняются в адресе</p></div><div id="loc-results"></div></div></section>' +
      seamBlock(SITE.seams.locations);

    var results = document.getElementById("loc-results");
    var count = document.getElementById("loc-count");
    var query = document.getElementById("loc-query");
    var sort = document.getElementById("loc-sort");
    var panel = main.querySelector("[data-filter-panel]");

    function filtered() {
      var q = norm(state.query);
      return SITE.locations.filter(function (item) {
        if (state.group !== "all" && item.group !== state.group) return false;
        if (state.control !== "all" && item.control !== state.control) return false;
        if (state.access !== "all" && item.access !== state.access) return false;
        if (!q) return true;
        return norm([item.name, item.summary, item.control, item.access, item.tier].join(" ")).indexOf(q) !== -1;
      }).sort(function (a, b) {
        if (state.sort === "name") return byName(a, b);
        if (state.sort === "chapter") return a.firstChapter - b.firstChapter;
        return a.group.localeCompare(b.group, "ru");
      });
    }

    function apply() {
      var list = filtered();
      count.textContent = list.length + " " + U.plural(list.length, ["место", "места", "мест"]);
      if (!list.length) {
        results.innerHTML = '<div class="empty"><h3>Пусто</h3><p>В этом сочетании фильтров нет локаций. Сбросьте фильтры и попробуйте снова.</p><div class="actions"><button class="link-arrow" type="button" data-reset>Сбросить</button></div></div>';
        var reset = results.querySelector("[data-reset]");
        if (reset) reset.addEventListener("click", resetAll);
        return;
      }
      results.innerHTML = '<div class="card-grid card-grid--3">' + list.map(locationCard).join("") + "</div>";
    }

    function updateTabs() {
      main.querySelectorAll("[data-group]").forEach(function (button) { button.setAttribute("aria-selected", button.dataset.group === state.group ? "true" : "false"); });
    }

    function updateChips() {
      main.querySelectorAll("[data-filter]").forEach(function (button) {
        var key = button.dataset.filter;
        button.setAttribute("aria-pressed", state[key] === button.dataset.value ? "true" : "false");
      });
    }

    function resetAll() {
      state.group = "all"; state.query = ""; state.control = "all"; state.access = "all";
      query.value = ""; updateTabs(); updateChips(); apply();
    }

    main.querySelectorAll("[data-group]").forEach(function (button) {
      button.addEventListener("click", function () { state.group = button.dataset.group; updateTabs(); apply(); });
    });
    main.querySelectorAll("[data-filter]").forEach(function (button) {
      button.addEventListener("click", function () {
        state[button.dataset.filter] = button.dataset.value;
        updateChips(); apply();
      });
    });
    query.addEventListener("input", function () { state.query = query.value; apply(); });
    sort.addEventListener("change", function () { state.sort = sort.value; apply(); });
    var toggle = main.querySelector("[data-filter-toggle]");
    if (toggle) toggle.addEventListener("click", function () {
      var open = panel.dataset.open !== "true";
      panel.dataset.open = open ? "true" : "false";
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    var resetButton = main.querySelector(".filter-actions [data-reset]");
    if (resetButton) resetButton.addEventListener("click", resetAll);
    apply();
    document.title = "Локации / Соляной протокол";
  }

  function unique(values) {
    return values.filter(function (value, i) { return values.indexOf(value) === i; });
  }

  /* Организации */

  function renderCorporations() {
    var groups = [{ id: "all", label: "Все" }, { id: "corp", label: "Корпорации" }, { id: "power", label: "Власть" }, { id: "collective", label: "Коллективы" }];
    var state = { group: "all", query: "", sort: "name" };
    var counts = { all: SITE.corporations.length, corp: 0, power: 0, collective: 0 };
    SITE.corporations.forEach(function (item) { counts[item.group] += 1; });

    main.innerHTML = pageHead("Мир / организации", "Кто держит Кассий", "Четыре корпорации, городской комитет и два коллектива, которые не считают себя властью, но без которых город не работает.", ["7 организаций", "4 корпорации", "2 коллектива"]) +
      '<div class="toolbar"><div class="wrap"><div class="toolbar-row toolbar-row--corporations"><div class="tabs" role="tablist" aria-label="Группы организаций">' + groups.map(function (group) {
        return '<button class="tab" type="button" role="tab" data-group="' + group.id + '" aria-selected="' + (group.id === "all" ? "true" : "false") + '">' + esc(group.label) + '<span class="count">' + counts[group.id] + "</span></button>";
      }).join("") + '</div><div class="toolbar-spacer"></div><div class="tool-field"><label for="corp-query">Поиск</label><input id="corp-query" type="search" placeholder="название, сфера" autocomplete="off"></div><div class="tool-field"><label for="corp-sort">Сортировка</label><select id="corp-sort"><option value="name">по имени</option><option value="founded">по году</option><option value="sector">по сфере</option></select></div></div></div></div>' +
      '<section class="section--tight"><div class="wrap"><div class="result-line"><p class="meta" id="corp-count"></p><p class="meta">уставы и договоры</p></div><div id="corp-results"></div></div></section>' +
      seamBlock(SITE.seams.corporations);

    var results = document.getElementById("corp-results");
    var count = document.getElementById("corp-count");
    var query = document.getElementById("corp-query");
    var sort = document.getElementById("corp-sort");

    function filtered() {
      var q = norm(state.query);
      return SITE.corporations.filter(function (item) {
        if (state.group !== "all" && item.group !== state.group) return false;
        if (!q) return true;
        return norm([item.name, item.sector, item.summary, item.motto, item.holdings].join(" ")).indexOf(q) !== -1;
      }).sort(function (a, b) {
        if (state.sort === "founded") return a.founded.localeCompare(b.founded);
        if (state.sort === "sector") return a.sector.localeCompare(b.sector, "ru");
        return byName(a, b);
      });
    }

    function apply() {
      var list = filtered();
      count.textContent = list.length + " " + U.plural(list.length, ["организация", "организации", "организаций"]);
      if (!list.length) {
        results.innerHTML = '<div class="empty"><h3>Ничего не найдено</h3><p>Попробуйте другое название или сбросьте фильтр.</p></div>';
        return;
      }
      results.innerHTML = '<div class="org-grid">' + list.map(orgCard).join("") + "</div>";
    }

    main.querySelectorAll("[data-group]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.group = button.dataset.group;
        main.querySelectorAll("[data-group]").forEach(function (item) { item.setAttribute("aria-selected", item === button ? "true" : "false"); });
        apply();
      });
    });
    query.addEventListener("input", function () { state.query = query.value; apply(); });
    sort.addEventListener("change", function () { state.sort = sort.value; apply(); });
    apply();
    document.title = "Организации / Соляной протокол";
  }

  /* Каталоги: имплантаты и вооружение */

  function renderCatalogue(kind) {
    var isImplant = kind === "implant";
    var items = isImplant ? SITE.implants : SITE.weapons;
    var groups = isImplant
      ? [{ id: "all", label: "Все" }, { id: "neuro", label: "Нейро" }, { id: "optic", label: "Оптика" }, { id: "body", label: "Тело" }, { id: "medical", label: "Медицина" }]
      : [{ id: "all", label: "Все" }, { id: "pistol", label: "Пистолеты" }, { id: "heavy", label: "Тяжёлое" }, { id: "nonlethal", label: "Нелетальное" }, { id: "handmade", label: "Кустарное" }];
    var legalities = unique(items.map(function (item) { return item.legality; }));
    var state = { group: "all", query: "", legality: "all", sort: "name", dir: 1 };
    var compact = window.matchMedia("(max-width: 900px)").matches;
    var counts = { all: items.length };
    items.forEach(function (item) { counts[item.group] = (counts[item.group] || 0) + 1; });
    var title = isImplant ? "Имплантаты" : "Вооружение";
    var eyebrow = isImplant ? "Мир / имплантаты" : "Мир / вооружение";
    var lead = isImplant
      ? "Восемь устройств, которые город ставит в тело. От разрешённого гнезда до зеркала, которого нет в лицензии."
      : "Семь единиц, которые город носит на ремне или в кармане. Служебные, кустарные и те, что не должны существовать.";

    main.innerHTML = pageHead(eyebrow, title, lead, [items.length + " записей", "фильтры по статусу", "сортировка по столбцам"]) +
      '<div class="toolbar"><div class="wrap"><div class="toolbar-row toolbar-row--catalogue"><div class="tabs" role="tablist" aria-label="Классы">' + groups.map(function (group) {
        var n = group.id === "all" ? items.length : (counts[group.id] || 0);
        return '<button class="tab" type="button" role="tab" data-group="' + group.id + '" aria-selected="' + (group.id === "all" ? "true" : "false") + '">' + esc(group.label) + '<span class="count">' + n + "</span></button>";
      }).join("") + '</div><div class="toolbar-spacer"></div><div class="tool-field"><label for="cat-query">Поиск</label><input id="cat-query" type="search" placeholder="название, производитель" autocomplete="off"></div><button class="filter-toggle" type="button" data-filter-toggle aria-expanded="' + (compact ? "false" : "true") + '"><span class="dot"></span>Фильтры</button></div>' +
      '<div class="filter-panel" data-open="' + (compact ? "false" : "true") + '" data-filter-panel><div class="filter-group"><p class="meta">Правовой статус</p><div class="chips"><button class="chip" type="button" data-filter="legality" data-value="all" aria-pressed="true">все</button>' + legalities.map(function (value) { return '<button class="chip" type="button" data-filter="legality" data-value="' + esc(value) + '" aria-pressed="false">' + esc(value) + "</button>"; }).join("") + '</div></div><div class="filter-actions"><button type="button" data-reset>Сбросить</button></div></div></div></div>' +
      '<section class="section--tight"><div class="wrap"><div class="result-line"><p class="meta" id="cat-count"></p><p class="meta sort-hint">нажмите на заголовок столбца для сортировки</p></div><div id="cat-results"></div></div></section>' +
      seamBlock(isImplant ? SITE.seams.implants : SITE.seams.weapons);

    var results = document.getElementById("cat-results");
    var count = document.getElementById("cat-count");
    var query = document.getElementById("cat-query");
    var panel = main.querySelector("[data-filter-panel]");

    function filtered() {
      var q = norm(state.query);
      return items.filter(function (item) {
        if (state.group !== "all" && item.group !== state.group) return false;
        if (state.legality !== "all" && item.legality !== state.legality) return false;
        if (!q) return true;
        return norm([item.name, item.cls, item.maker, item.summary, item.bio, item.legality].join(" ")).indexOf(q) !== -1;
      }).sort(function (a, b) {
        var left = a[state.sort];
        var right = b[state.sort];
        if (Array.isArray(left)) left = left.join(",");
        if (Array.isArray(right)) right = right.join(",");
        return String(left).localeCompare(String(right), "ru") * state.dir;
      });
    }

    function sortButton(key, label) {
      var active = state.sort === key;
      return '<button type="button" data-sort="' + key + '"' + (active ? ' data-sort-active="true"' : "") + ">" + esc(label) + (active ? (state.dir === 1 ? " ↑" : " ↓") : "") + "</button>";
    }

    function table(list) {
      var columns = isImplant
        ? [["name", "Название"], ["cls", "Класс"], ["maker", "Производитель"], ["legality", "Статус"], ["risk", "Риск"], ["chapters", "Главы"]]
        : [["name", "Название"], ["cls", "Класс"], ["maker", "Производитель"], ["legality", "Статус"], ["ammo", "Боеприпас"], ["chapters", "Главы"]];
      var mobileSort = '<div class="tool-field catalogue-mobile-sort"><label for="cat-mobile-sort">Сортировка</label><select id="cat-mobile-sort" data-mobile-sort>' + columns.map(function (column) {
        return '<option value="' + column[0] + '"' + (state.sort === column[0] ? " selected" : "") + ">" + esc(column[1]) + "</option>";
      }).join("") + "</select></div>";
      return mobileSort + '<div class="table-wrap"><table class="data"><thead><tr>' + columns.map(function (column) {
        return "<th>" + sortButton(column[0], column[1]) + "</th>";
      }).join("") + "</tr></thead><tbody>" + list.map(function (item) {
        return '<tr><td class="name" data-label="' + esc(columns[0][1]) + '"><a href="' + U.dossierUrl(item.id) + '">' + esc(item.name) + '</a></td><td data-label="' + esc(columns[1][1]) + '"><span class="mono">' + esc(item.cls) + '</span></td><td data-label="' + esc(columns[2][1]) + '"><span class="mono">' + esc(item.maker) + '</span></td><td data-label="' + esc(columns[3][1]) + '">' + badge(item.legality) + '</td><td data-label="' + esc(columns[4][1]) + '"><span class="mono">' + esc(isImplant ? item.risk : item.ammo) + '</span></td><td data-label="' + esc(columns[5][1]) + '"><span class="mono">' + item.chapters.map(function (n) { return '<a class="link-quiet" href="' + U.chapterUrl(n) + '">' + n + "</a>"; }).join(", ") + "</span></td></tr>";
      }).join("") + "</tbody></table></div>";
    }

    function apply() {
      var list = filtered();
      count.textContent = list.length + " " + U.plural(list.length, ["запись", "записи", "записей"]);
      if (!list.length) {
        results.innerHTML = '<div class="empty"><h3>Пусто</h3><p>В этом фильтре нет записей. Сбросьте статус или поиск.</p><div class="actions"><button class="link-arrow" type="button" data-reset>Сбросить</button></div></div>';
        var reset = results.querySelector("[data-reset]");
        if (reset) reset.addEventListener("click", resetAll);
        return;
      }
      results.innerHTML = table(list);
    }

    function updateChips() {
      main.querySelectorAll("[data-filter]").forEach(function (button) {
        button.setAttribute("aria-pressed", state[button.dataset.filter] === button.dataset.value ? "true" : "false");
      });
    }

    function resetAll() {
      state.group = "all"; state.query = ""; state.legality = "all"; state.sort = "name"; state.dir = 1;
      query.value = "";
      main.querySelectorAll("[data-group]").forEach(function (button) { button.setAttribute("aria-selected", button.dataset.group === "all" ? "true" : "false"); });
      updateChips(); apply();
    }

    main.querySelectorAll("[data-group]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.group = button.dataset.group;
        main.querySelectorAll("[data-group]").forEach(function (item) { item.setAttribute("aria-selected", item === button ? "true" : "false"); });
        apply();
      });
    });
    main.querySelectorAll("[data-filter]").forEach(function (button) {
      button.addEventListener("click", function () { state.legality = button.dataset.value; updateChips(); apply(); });
    });
    query.addEventListener("input", function () { state.query = query.value; apply(); });
    results.addEventListener("click", function (event) {
      var button = event.target.closest("[data-sort]");
      if (!button) return;
      var key = button.dataset.sort;
      if (state.sort === key) state.dir *= -1;
      else { state.sort = key; state.dir = 1; }
      apply();
    });
    results.addEventListener("change", function (event) {
      var select = event.target.closest("[data-mobile-sort]");
      if (!select) return;
      state.sort = select.value;
      state.dir = 1;
      apply();
    });
    var toggle = main.querySelector("[data-filter-toggle]");
    if (toggle) toggle.addEventListener("click", function () {
      var open = panel.dataset.open !== "true";
      panel.dataset.open = open ? "true" : "false";
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    var resetButton = main.querySelector(".filter-actions [data-reset]");
    if (resetButton) resetButton.addEventListener("click", resetAll);
    apply();
    document.title = title + " / Соляной протокол";
  }

  /* Галерея */

  function renderGallery() {
    var groups = [{ id: "all", label: "Все" }, { id: "Персонажи", label: "Персонажи" }, { id: "Локации", label: "Локации" }, { id: "Техника", label: "Техника" }, { id: "Обложки", label: "Обложки" }];
    var state = { group: "all", sort: "chapter" };
    var counts = { all: SITE.gallery.length };
    SITE.gallery.forEach(function (item) { counts[item.type] = (counts[item.type] || 0) + 1; });

    main.innerHTML = pageHead("Архив / пластины", "Галерея", "Контактный лист Кассия: улицы, ярусы, лица и обложки. Все фотографии тонированы и приведены к локальным размерам.", [SITE.gallery.length + " пластин", "5 разделов", "свободные лицензии"]) +
      '<div class="toolbar"><div class="wrap"><div class="toolbar-row toolbar-row--gallery"><div class="tabs" role="tablist" aria-label="Разделы галереи">' + groups.map(function (group) {
        var n = group.id === "all" ? SITE.gallery.length : (counts[group.id] || 0);
        return '<button class="tab" type="button" role="tab" data-group="' + group.id + '" aria-selected="' + (group.id === "all" ? "true" : "false") + '">' + esc(group.label) + '<span class="count">' + n + "</span></button>";
      }).join("") + '</div><div class="toolbar-spacer"></div><div class="tool-field"><label for="gal-sort">Сортировка</label><select id="gal-sort"><option value="chapter">по главе</option><option value="title">по названию</option><option value="type">по разделу</option></select></div></div></div></div>' +
      '<section class="section--tight"><div class="wrap"><div class="result-line"><p class="meta" id="gal-count"></p><p class="meta">клик открывает пластину</p></div><div class="gallery-grid" id="gal-results"></div></div></section>' +
      seamBlock(SITE.seams.gallery);

    var results = document.getElementById("gal-results");
    var count = document.getElementById("gal-count");
    var sort = document.getElementById("gal-sort");
    var current = [];

    function filtered() {
      return SITE.gallery.filter(function (item) { return state.group === "all" || item.type === state.group; }).sort(function (a, b) {
        if (state.sort === "title") return a.title.localeCompare(b.title, "ru");
        if (state.sort === "type") return a.type.localeCompare(b.type, "ru");
        return a.chapter - b.chapter;
      });
    }

    function apply() {
      current = filtered();
      count.textContent = current.length + " " + U.plural(current.length, ["пластина", "пластины", "пластин"]);
      results.innerHTML = current.map(function (item) { return galleryFigure(item); }).join("");
    }

    main.querySelectorAll("[data-group]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.group = button.dataset.group;
        main.querySelectorAll("[data-group]").forEach(function (item) { item.setAttribute("aria-selected", item === button ? "true" : "false"); });
        apply();
      });
    });
    sort.addEventListener("change", function () { state.sort = sort.value; apply(); });
    apply();
    initLightbox(function () { return current; });
    document.title = "Галерея / Соляной протокол";
  }

  function initLightbox(getCurrent) {
    var dialog = document.createElement("dialog");
    dialog.className = "lightbox";
    dialog.id = "lightbox";
    dialog.setAttribute("aria-label", "Просмотр пластины");
    dialog.innerHTML = '<div class="dialog-head"><span class="dialog-title">Пластина</span><button class="dialog-close" type="button" data-close-lightbox aria-label="Закрыть просмотр">×</button></div><div class="dialog-body"><div class="lb-stage" id="lb-stage"></div><div class="lb-info"><div><h3 id="lb-title"></h3><p class="meta" id="lb-meta"></p><p class="meta" id="lb-credit"></p><p class="seam lb-seam" id="lb-seam"></p></div><div class="lb-nav"><span class="lb-count" id="lb-count"></span><button type="button" data-lb-prev aria-label="Предыдущая пластина">←</button><button type="button" data-lb-next aria-label="Следующая пластина">→</button></div></div></div>';
    document.body.appendChild(dialog);
    var stage = dialog.querySelector("#lb-stage");
    var title = dialog.querySelector("#lb-title");
    var meta = dialog.querySelector("#lb-meta");
    var credit = dialog.querySelector("#lb-credit");
    var counter = dialog.querySelector("#lb-count");
    var currentList = [];
    var index = 0;

    function open(id) {
      currentList = typeof getCurrent === "function" ? getCurrent() : currentList;
      index = currentList.findIndex(function (item) { return item.id === id; });
      if (index < 0) index = 0;
      render();
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      try { history.replaceState(null, "", "#" + id); } catch (error) { location.hash = id; }
    }

    function close() {
      if (dialog.open) dialog.close();
      else dialog.removeAttribute("open");
      try { history.replaceState(null, "", location.pathname + location.search); } catch (error) { /* file:// */ }
    }

    function render() {
      var item = currentList[index];
      if (!item) return;
      if (item.cover) {
        stage.innerHTML = U.cover(item.cover, { large: true });
      } else {
        stage.innerHTML = U.img(item.img, { alt: item.title, focus: item.focus, sizes: "90vw", loading: "eager" });
      }
      title.textContent = item.title;
      meta.textContent = [item.type, item.note, item.chapter ? "глава " + item.chapter : ""].filter(Boolean).join(" / ");
      if (item.cover) {
        credit.textContent = "Типографическая обложка. Демонстрационный материал.";
      } else {
        var image = SITE.images[item.img];
        if (image) credit.textContent = "Фото: " + esc(image.artist);
        else credit.textContent = "";
      }
      dialog.querySelector("#lb-seam").textContent = item.seam || SITE.seams.gallery;
      counter.textContent = (index + 1) + " / " + currentList.length;
    }

    function step(delta) {
      index = (index + delta + currentList.length) % currentList.length;
      render();
      try { history.replaceState(null, "", "#" + currentList[index].id); } catch (error) { /* file:// */ }
    }

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) close();
    });
    dialog.querySelector("[data-close-lightbox]").addEventListener("click", close);
    dialog.querySelector("[data-lb-prev]").addEventListener("click", function () { step(-1); });
    dialog.querySelector("[data-lb-next]").addEventListener("click", function () { step(1); });
    document.addEventListener("keydown", function (event) {
      if (!dialog.open) return;
      if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
      if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
    });
    document.addEventListener("click", function (event) {
      var trigger = event.target.closest("[data-lightbox]");
      if (trigger) open(trigger.dataset.lightbox);
    });
    var hash = location.hash.slice(1);
    if (hash) {
      var found = SITE.gallery.find(function (item) { return item.id === hash; });
      if (found) window.setTimeout(function () { open(hash); }, 120);
    }
  }

  /* Автор и проект */

  function renderAbout() {
    var volume = window.SolSound && window.SolSound.getVolume ? Math.round(window.SolSound.getVolume() * 100) : 70;

    main.innerHTML = pageHead("Архив / автор", "Илья Верес", "Пишет мокрый биотех-детектив и мрачную фантастику. Живёт в городе, где тоже идёт дождь по расписанию.", ["демонстрационный автор", "1 роман", "1 повесть", "1 сборник", "1 артбук"]) +
      '<section class="section"><div class="wrap author-grid"><div class="author-portrait"><span class="author-monogram" aria-hidden="true">ИВ</span><p class="meta mt-8">фотография автора не публикуется</p></div><div class="author-body"><p class="eyebrow">кратко</p><p class="lead mt-16">Илья Верес родился в портовом городе, который позже стал Кассием. Работал грузчиком, техником связи и архивистом. В 2026 году вышли сборник «Мокрый след» и роман «Соляной протокол». Книга писалась как архив: с документами, досье и служебными пометками на полях.</p><p>Верес не любит интервью и не появляется на фотографиях. В архиве нет ни одного его портрета. Это не мистификация, а привычка: он считает, что автор должен быть слышен, а не виден.</p><p class="quote">Я пишу не о будущем. Я пишу о настоящем, у которого отключили рекламу.</p><div class="note-sign">Илья Верес / Кассий</div></div></div></section>' +
      '<section class="section" id="project"><div class="wrap"><div class="section-head"><span class="num">01 / проект</span><h2>О проекте</h2></div><div class="note"><div><p class="meta">архив</p><p class="meta">34 главы</p><p class="meta">бесплатно</p></div><div class="note-body"><p>«Соляной протокол» — роман в форме архива: главы, документы, досье и служебные пометки на полях. Книга, автор, город и персонажи вымышлены.</p><p>Роман публикуется по журнальной модели, а не разом. Целиком открыты главы 1-5. Главы 6-10 показаны фрагментом: три первых абзаца и объём главы. Главы 11-34 открываются по мере подготовки. Это не скрытость, а ритм: тексты существуют, но читаются в том порядке, в котором задуманы.</p><p><b>С чего начать.</b> Читателю — глава 1, дальше по содержанию в разделе «Книга». Исследователю мира — «Разрез Кассия», персонажи и хронология. Издателю — контакт ниже: полная рукопись (34 главы) существует целиком и передаётся по запросу.</p></div></div></div></section>' +
      '<section class="section" id="rights"><div class="wrap"><div class="section-head"><span class="num">02 / права</span><h2>Контакт для прав</h2></div>' + contactBlock(true) + '</div></section>' +
      '<section class="section" id="sound"><div class="wrap"><div class="section-head"><span class="num">03 / звук</span><h2>Музыка, эффекты и озвучка</h2></div><div class="note"><div><p class="meta">музыка</p><p class="meta">эффекты</p><p class="meta">голос</p></div><div class="note-body"><p>Музыка и эффекты по умолчанию выключены: их включает кнопка «Звук» в шапке, браузер разрешает воспроизведение после действия пользователя. До согласия аудиофайлы не загружаются. Выбор запоминается в браузере. Кнопка «Звук» глушит музыку, эффекты, слой и озвучку целиком; кнопки «Озвучить» и проверки звука включают его, если он был выключен.</p><p>Эффекты работают на кнопках, вкладках, фильтрах, меню, поиске, карте, графе и пластинах. Озвучка работает локальным голосом браузера: кнопка «Озвучить» на главах и в досье. Глава читается по абзацам: читаемый абзац подсвечивается, страница сама докручивается до него, под кнопкой виден счётчик «абзац N из M». Полностью открытые главы можно слушать записью: кнопка «Слушать главу» появляется сама, когда в архиве появляется аудиофайл главы. Режим (только голос или вместе с темой), русский голос и темп речи выбираются в микшере звука. Если русского голоса нет, браузер возьмёт системный.</p><p class="meta">Общая громкость музыки, эффектов и голоса.</p><div class="volume-row"><label for="sound-volume">Громкость</label><input id="sound-volume" class="volume-slider" type="range" min="0" max="100" step="1" value="' + volume + '" data-volume aria-label="Общая громкость"><output id="sound-volume-value" class="volume-value" for="sound-volume" data-volume-value>' + volume + '%</output></div><div class="sub-actions"><button class="filter-toggle" type="button" data-sound-test="music">Проверить музыку</button><button class="filter-toggle" type="button" data-sound-test="effect">Проверить эффект</button><button class="filter-toggle" type="button" data-sound-test="voice">Проверить голос</button></div></div></div></div></section>' +
      seamBlock(SITE.seams.about);

    document.title = "Илья Верес / Соляной протокол";
  }

  /* Кредиты: отдельная служебная страница атрибуции (изображения и аудио), noindex */

  function renderCredits() {
    var imageCount = Object.keys(SITE.images).length;
    var credits = Object.keys(SITE.images).map(function (slug) {
      var image = SITE.images[slug];
      return '<div class="credit-row"><span class="credit-title">' + esc(imageLabels[slug] || slug) + '</span><span class="meta">' + esc(image.artist) + '</span><span class="meta">' + esc(image.license) + '</span><a class="link-quiet" href="' + esc(image.page) + '" target="_blank" rel="noopener">источник</a></div>';
    }).join("");
    var audioCredits = soundPack.map(function (row) {
      return '<div class="credit-row"><span class="credit-title">' + esc(row.label) + '</span><span class="meta">' + esc(row.desc) + ", " + esc(row.dur) + '</span><span class="meta">' + esc(row.license || "старый набор") + '</span><span class="meta">assets/audio/' + esc(row.file) + "</span></div>";
    }).join("");
    main.innerHTML = pageHead("Архив / кредиты", "Кредиты и лицензии", "Атрибуция всего, что архив использует помимо текста: фотографии и аудио. Страница служебная, отдельно от читательских разделов.", [imageCount + " изображений", soundPack.length + " аудиофайлов", "свободные лицензии"]) +
      '<section class="section"><div class="wrap"><div class="section-head"><span class="num">01 / изображения</span><h2>Фотографии</h2></div><div class="credit-list">' + credits + '</div><p class="meta mt-24">Фотографии тонированы и кадрированы для демонстрационного макета. Оригиналы доступны по ссылкам «источник». Авторы и лицензии также продублированы в комментариях исходного кода.</p></div></section>' +
      '<section class="section"><div class="wrap"><div class="section-head"><span class="num">02 / аудио</span><h2>Музыка, эффекты и сцены</h2></div><div class="credit-list">' + audioCredits + '</div><p class="meta mt-24">Прослушать треки целиком можно на аудио-стенде. Файлы лежат в assets/audio/packs, лицензия указана в строке каждого.</p></div></section>' +
      '<section class="section"><div class="wrap"><div class="section-head"><span class="num">03 / шрифты</span><h2>Шрифты</h2></div><div class="note"><div><p class="meta">Literata</p><p class="meta">Unbounded</p><p class="meta">IBM Plex Mono</p></div><div class="note-body"><p>Текст набран Literata, заголовки — Unbounded, служебные пометки — IBM Plex Mono. Все три семейства распространяются по открытой лицензии SIL Open Font License и подключены локально, без внешних запросов.</p></div></div></div></section>' +
      seamBlock(SITE.seams.about);
    document.title = "Кредиты и лицензии / Соляной протокол";
  }

  /* Поддержка */

  function renderSupport() {
    var support = SITE.support || {};
    var platforms = (support.platforms || []).map(function (p) {
      var url = String(p.url || "").trim();
      if (url) {
        return '<article class="support-card" data-platform="' + esc(p.id) + '"><p class="eyebrow">' + esc(p.label) + "</p><h2>" + esc(p.name) + "</h2><p>" + esc(p.text) + '</p><div class="support-actions"><a class="support-btn" href="' + esc(url) + '" target="_blank" rel="noopener">Открыть ' + esc(p.name) + "</a></div></article>";
      }
      return '<article class="support-card" data-platform="' + esc(p.id) + '"><p class="eyebrow">' + esc(p.label) + "</p><h2>" + esc(p.name) + "</h2><p>" + esc(p.text) + '</p><div class="support-actions"><span class="meta">ссылка появится позже</span></div></article>';
    }).join("");
    main.innerHTML = pageHead("Архив / поддержка", "Поддержать автора", support.lead || "", ["boosty", "telegram", "donationalerts", "архив остаётся бесплатным"]) +
      (platforms ? '<section class="section--tight" id="platforms"><div class="wrap"><div class="section-head"><span class="num">01 / платформы</span><h2>Где поддержать</h2></div><div class="card-grid card-grid--3 support-grid">' + platforms + '</div></div></section>' : "") +
      '<section class="section" id="whereto"><div class="wrap"><div class="section-head"><span class="num">02 / куда идёт</span><h2>На что уходит поддержка</h2></div><div class="card-grid card-grid--3"><div class="info-card"><h3>Сайт и адрес</h3><p class="meta meta--plain">Архив должен оставаться на своём адресе и открываться быстро: это фиксированный минимум, без которого его не существует.</p></div><div class="info-card"><h3>Вычитка</h3><p class="meta meta--plain">34 главы читаются по одной за сессию: время на сверку фактов города, дат и имён. Поддержка ускоряет этот ритм.</p></div><div class="info-card"><h3>Независимость</h3><p class="meta meta--plain">Архив не берёт рекламу и не собирает данные. Единственный способ остаться таким — закрывать расходы напрямую.</p></div></div></div></section>' +
      '<section class="section"><div class="wrap"><div class="section-head"><span class="num">03 / без денег</span><h2>Помочь без доната</h2></div><div class="note"><div><p class="meta">рассказать</p><p class="meta">опечатка</p><p class="meta">связь</p></div><div class="note-body"><p><b>Рассказать о романе.</b> Самая честная валюта архива — читатель. Если страница зацепила, отправьте её одному человеку, которому это подойдёт.</p><p><b>Опечатка или ошибка мира.</b> Нашли нестыковку в датах, именах или карте — напишите, это часть вычитки.</p><p><b>Издателю.</b> Полная рукопись (34 главы) существует целиком и передаётся по запросу — контакт для прав ниже.</p></div></div></div></section>' +
      '<section class="section"><div class="wrap">' + contactBlock(false) + "</div></section>";
    document.title = "Поддержать автора / Соляной протокол";
  }

  /* Аудио-стенд */

  var soundPack = [
    { file: "packs/weave.mp3", label: "weave", desc: "город Полотна, база графа связей", dur: "29 с", license: "CC0 1.0, TinyWorlds (OpenGameArt)" },
    { file: "packs/station.mp3", label: "station", desc: "низкий гул станции, страница 404", dur: "80 с", license: "CC0 1.0, gmason (OpenGameArt)" },
    { file: "packs/ui-click.mp3", label: "ui-click", desc: "клик интерфейса", dur: "0.4 с", license: "CC0 / PD" },
    { file: "packs/ui-popup.mp3", label: "ui-popup", desc: "бип всплывашки, поиск и меню", dur: "1.2 с", license: "Public domain" },
    { file: "packs/keys.mp3", label: "keys", desc: "механические клавиши IBM Model M, на сайте играет первый фрагмент", dur: "4.3 с", license: "CC0, Anonimski" },
    { file: "packs/machines.mp3", label: "machines", desc: "заводской цех, база части 2", dur: "90 с", license: "CC0 / PD" },
    { file: "packs/drone.mp3", label: "drone", desc: "пропеллерный низкий гул, слой части 3", dur: "18 с", license: "CC BY-SA 4.0, Versatile Virtuoso" },
    { file: "packs/hum-low.mp3", label: "hum-low", desc: "гул кондиционера, слой части 2", dur: "14 с", license: "CC BY 4.0, Gravity Sound" },
    { file: "packs/rain-heavy.mp3", label: "rain-heavy", desc: "плотный дождь, база главной и части 1", dur: "120 с", license: "Wikimedia Commons" },
    { file: "packs/sea.mp3", label: "sea", desc: "море, страница поддержки", dur: "21 с", license: "CC BY-SA 4.0, Ganesh Mohan T" },
    { file: "packs/siren-far.mp3", label: "siren-far", desc: "дальняя сирена, слой досье", dur: "15 с", license: "Public domain, lezer" },
    { file: "packs/city-night.mp3", label: "city-night", desc: "улица в час ночи, база разделов мира", dur: "72 с", license: "CC BY-SA 4.0, Subhashish Panigrahi" }
  ];

  var soundBase = [
    { file: "rain.mp3", label: "rain", desc: "мягкий дождь, карта города", dur: "48 с" },
    { file: "paper.mp3", label: "paper", desc: "бумага и страницы, библиотека и книга", dur: "48 с" },
    { file: "industry.mp3", label: "industry", desc: "промышленный фон, издателям и питч", dur: "48 с" },
    { file: "neon.mp3", label: "neon", desc: "неон, галерея", dur: "48 с" },
    { file: "signal.mp3", label: "signal", desc: "сигнал, страница автора", dur: "48 с" }
  ];

  /* Эффекты стенда, сгруппированы по назначению: 32 сэмпла. */
  var soundFxGroups = [
    { title: "Интерфейс", items: [
      ["click", "Клик кнопки"],
      ["open", "Всплывашка — открыть"],
      ["close", "Всплывашка — закрыть"],
      ["page", "Клавиши — переход"],
      ["tick", "Тик машинки на главной"],
      ["toggle", "Переключатель"],
      ["select", "Выбор опции"],
      ["remove", "Снятие отметки"],
      ["chime", "Переход страницы"],
      ["hint", "Подсказка"],
      ["boot", "Включение звука"],
      ["key", "Одиночная клавиша"]
    ] },
    { title: "Слой 2 и помехи", items: [
      ["glitch", "Переключение слоя 2"],
      ["buzz", "Электрический глитч"],
      ["roar", "Глитч-рёв"],
      ["radio", "Сломанная частота"]
    ] },
    { title: "Пластины и переходы", items: [
      ["shutter", "Затвор пластины"],
      ["shutterLong", "Длинный затвор"],
      ["whoosh", "Вуш перехода"],
      ["whooshCine", "Кинематографичный вуш"],
      ["windSwoosh", "Ветровой свист"]
    ] },
    { title: "Сигналы", items: [
      ["found", "Поиск — результат"],
      ["error", "Ошибка"],
      ["reject", "Отказ"],
      ["confirm", "Подтверждение"],
      ["affirm", "Киберподтверждение"],
      ["crystal", "Кристальный звон"],
      ["alarm", "Аварийный сигнал"],
      ["buzzer", "Цифровой зуммер"]
    ] },
    { title: "Вода и погода", items: [
      ["splash", "Всплеск"],
      ["bubble", "Пузырь"],
      ["thunder", "Гром"]
    ] }
  ];

  var soundScenes = [
    { key: "p1", track: "rain-heavy", layer: "none", label: "Часть 1 — дождь" },
    { key: "p2", track: "machines", layer: "hum-low", label: "Часть 2 — машины и гул" },
    { key: "p3", track: "rain-heavy", layer: "drone", label: "Часть 3 — дождь и дрон" },
    { key: "dossier", track: "city-night", layer: "siren-far", label: "Досье — город и сирена" },
    { key: "city", track: "city-night", layer: "none", label: "Мир — ночной город" },
    { key: "map", track: "rain", layer: "none", label: "Карта — мягкий дождь" },
    { key: "library", track: "paper", layer: "none", label: "Библиотека — бумага" },
    { key: "gallery", track: "neon", layer: "none", label: "Галерея — неон" },
    { key: "about", track: "signal", layer: "none", label: "Автор — радиосигнал" },
    { key: "credits", track: "paper", layer: "none", label: "Кредиты — бумага" },
    { key: "publishers", track: "industry", layer: "none", label: "Издателям — индустрия" },
    { key: "sea", track: "sea", layer: "none", label: "Поддержка — море" },
    { key: "weave", track: "weave", layer: "none", label: "Полотно — граф связей" },
    { key: "station", track: "station", layer: "none", label: "404 — станция без расписания" }
  ];

  /* Маршруты: какая страница какую тему и слой играет. */
  var soundRoutes = [
    ["Главная", "rain-heavy — плотный дождь", "нет"],
    ["Библиотека и книга", "paper — бумага и страницы", "нет"],
    ["Главы", "часть 1 — rain-heavy, часть 2 — machines, часть 3 — rain-heavy", "часть 2 — hum-low, часть 3 — drone"],
    ["Галерея пластин", "neon — холодные арпеджио", "нет"],
    ["Мир, персонажи, локации, организации, имплантаты, оружие, словарь, хронология", "city-night — улица в час ночи", "нет"],
    ["Карта города", "rain — мягкий дождь над разрезом", "нет"],
    ["Граф Полотна", "weave — город Полотна", "нет"],
    ["Досье", "city-night — улица в час ночи", "siren-far — дальняя сирена"],
    ["Об авторе", "signal — радиосигнал", "нет"],
    ["Кредиты изображений", "paper — бумага", "нет"],
    ["Издателям и питч", "industry — промышленный фон", "нет"],
    ["Поддержка", "sea — море", "нет"],
    ["Аудио-стенд", "вручную, тема не стартует", "вручную"],
    ["Страница 404", "station — гул станции", "встроенный гул страницы"]
  ];

  function soundRow(row) {
    return '<div class="credit-row"><span class="credit-title">' + esc(row.label) + '</span><span class="meta">' + esc(row.desc) + ", " + esc(row.dur) + '</span><span class="meta">' + esc(row.license || "старый набор") + '</span><button class="filter-toggle" type="button" data-play="assets/audio/' + esc(row.file) + '" aria-pressed="false">Пуск</button></div>';
  }

  function ensureSound() {
    var ss = window.SolSound;
    if (!ss) return null;
    var state = ss.getState ? ss.getState() : null;
    if (state && !state.enabled) ss.setEnabled(true);
    return ss;
  }

  function renderSounds() {
    var packRows = soundPack.map(soundRow).join("");
    var baseRows = soundBase.map(soundRow).join("");
    var sceneButtons = soundScenes.map(function (item) {
      return '<button class="filter-toggle" type="button" data-scene="' + item.key + '">' + esc(item.label) + "</button>";
    }).join("");
    var volume = window.SolSound && window.SolSound.getVolume ? Math.round(window.SolSound.getVolume() * 100) : 70;
    var ambState = window.SolSound && window.SolSound.getState ? window.SolSound.getState() : null;
    var ambPercent = Math.round((ambState && ambState.ambGain ? ambState.ambGain : 1) * 100);
    var musicPercent = Math.round((ambState && typeof ambState.musicGain === "number" ? ambState.musicGain : 1) * 100);
    var fxPercent = Math.round((ambState && typeof ambState.fxGain === "number" ? ambState.fxGain : 1) * 100);
    var fxGroupsHtml = soundFxGroups.map(function (group, gi) {
      var buttons = group.items.map(function (item) {
        return '<button class="filter-toggle" type="button" data-fx="' + item[0] + '">' + esc(item[1]) + "</button>";
      }).join("");
      return '<p class="fx-group-title">' + (gi + 1) + " / " + esc(group.title) + '</p><div class="sub-actions">' + buttons + "</div>";
    }).join("");
    var volumeRow = '<p class="meta mt-16">Общая громкость, 0 — 100%.</p><div class="volume-row"><label for="sound-volume">Громкость</label><input id="sound-volume" class="volume-slider" type="range" min="0" max="100" step="1" value="' + volume + '" data-volume aria-label="Общая громкость"><output id="sound-volume-value" class="volume-value" for="sound-volume" data-volume-value>' + volume + '%</output></div>';
    var routeRows = soundRoutes.map(function (row) {
      return '<div class="credit-row"><span class="credit-title">' + esc(row[0]) + '</span><span class="meta">база: ' + esc(row[1]) + '</span><span class="meta">слой: ' + esc(row[2]) + "</span></div>";
    }).join("");

    main.innerHTML = pageHead("Архив / звук", "Аудио-стенд", "Полный стенд звука архива: эффекты по группам с автопрогоном, темы и файлы пака, сцены романа, микшер и маршруты. Каждая кнопка звучит здесь же, без переходов. Фоновая тема стенда не стартует сама, чтобы не мешала проверке, — темы включаются кнопками «Пуск».", ["32 эффекта", "17 файлов", "14 сцен", "свободные лицензии"]) +
      '<nav class="stand-nav" aria-label="Разделы стенда">' + [["effects", "Эффекты"], ["pack", "Темы и файлы"], ["scenes", "Сцены"], ["layer", "Слой"], ["mixer", "Микшер"], ["routes", "Маршруты"], ["sources", "Кредиты"]].map(function (l) { return '<a href="#' + l[0] + '">' + l[1] + "</a>"; }).join("") + "</nav>" +
      '<section class="section" id="effects"><div class="wrap"><div class="section-head"><span class="num">01 / эффекты</span><h2>Сэмплы по группам</h2></div><div class="note"><div><p class="meta">32 сэмпла</p><p class="meta">5 групп</p><p class="meta">автопрогон</p></div><div class="note-body"><p>Каждая кнопка — сэмпл из пака: интерфейс, глитчи слоя 2, затворы пластин, переходы, сигналы, вода и погода. На живом сайте свои звуки у кнопок, меню, поиска, фильтров и вкладок, у пластин (затвор и длинный затвор обложек), слоя 2 (глитч), карты (пузырь на дне, глитч на слое, подтверждение перехода по связи), поддержки (всплеск) и случайной главы (вуш). Часть редких драматичных сэмплов (гром, радио, алармы, рёв, звон) остаётся на стенде: на страницах для них нет частого события, чтобы не перегружать интерфейс. Если файл сэмпла не загрузился, эффект синтезируется тонами WebAudio. Если звук был выключен, первая кнопка включит его сама.</p><div class="sub-actions"><button class="filter-toggle" type="button" data-fx-run aria-pressed="false">Прогнать все эффекты</button><span class="meta" data-fx-progress role="status"></span></div>' + fxGroupsHtml + '</div></div></div></div></section>' +
      '<section class="section" id="pack"><div class="wrap"><div class="section-head"><span class="num">02 / библиотека</span><h2>Темы и файлы</h2></div><div class="credit-list">' + packRows + baseRows + '</div><p class="meta mt-24">В строке каждого файла указаны источник, автор и лицензия. «Пуск» играет файл целиком и превращается в «Стоп», одновременно играет один файл.</p></div></section>' +
      '<section class="section" id="scenes"><div class="wrap"><div class="section-head"><span class="num">03 / сцены</span><h2>Амбиенты</h2></div><div class="note"><div><p class="meta">14 сцен</p><p class="meta">все маршруты</p></div><div class="note-body"><p>Кнопка переключает фоновый трек страницы так же, как это делают главы и разделы: у части 3 дрон идёт поверх дождя, у части 2 гул под машинами, у досье дальняя сирена поверх ночного города. Сцены повторяют все маршруты архива: от главной и глав до библиотеки, галереи, карты, автора, кредитов, издателей, поддержки, графа и станции. Фон играет циклом, пока не сменишь сцену или страницу. Повторный клик по активной сцене выключает фон. Тумблер «Фон» глушит и возвращает фон целиком — настройка запоминается в браузере.</p><div class="sub-actions"><button class="filter-toggle" type="button" data-fon-toggle>Фон: вкл</button>' + sceneButtons + '</div><p class="meta mt-16" data-now-playing>Фон не запущен — включите сцену.</p></div></div></div></section>' +
      '<section class="section" id="layer"><div class="wrap"><div class="section-head"><span class="num">04 / слой</span><h2>Второй слой амбиента</h2></div><div class="note"><div><p class="meta">вкл / выкл</p><p class="meta">громкость слоя</p></div><div class="note-body"><p>Второй слой — тихий звук поверх базы: гул под машинами, дрон под дождём, сирена в досье. Слой можно выключить совсем или сделать громче и тише независимо от общей громкости — например, оставить только дождь. Настройка запоминается в браузере и действует на всех страницах архива.</p><div class="sub-actions"><button class="filter-toggle" type="button" data-amb-toggle>Слой: вкл</button></div><p class="meta mt-16">Громкость слоя, 0 — 150%.</p><div class="volume-row"><label for="amb-gain">Слой</label><input id="amb-gain" class="volume-slider" type="range" min="0" max="150" step="5" value="' + ambPercent + '" data-amb-gain aria-label="Громкость второго слоя"><output id="amb-gain-value" class="volume-value" for="amb-gain" data-amb-gain-value>' + ambPercent + '%</output></div></div></div></div></section>' +
      '<section class="section" id="mixer"><div class="wrap"><div class="section-head"><span class="num">05 / микшер</span><h2>Громкости</h2></div><div class="note"><div><p class="meta">общая</p><p class="meta">музыка</p><p class="meta">эффекты</p></div><div class="note-body"><p>Тот же микшер, что открывается кнопкой «Микшер» в шапке: общая громкость умножает базовые уровни музыки, эффектов и голоса, ползунки ниже задают их баланс. Значения хранятся в браузере и действуют на всех страницах архива.</p>' + volumeRow + '<p class="meta mt-16">Музыка, 0 — 150%.</p><div class="volume-row"><label for="music-gain">Музыка</label><input id="music-gain" class="volume-slider" type="range" min="0" max="150" step="5" value="' + musicPercent + '" data-music-gain aria-label="Громкость музыки"><output id="music-gain-value" class="volume-value" for="music-gain" data-music-gain-value>' + musicPercent + '%</output></div><p class="meta mt-16">Эффекты, 0 — 150%.</p><div class="volume-row"><label for="fx-gain">Эффекты</label><input id="fx-gain" class="volume-slider" type="range" min="0" max="150" step="5" value="' + fxPercent + '" data-fx-gain aria-label="Громкость эффектов"><output id="fx-gain-value" class="volume-value" for="fx-gain" data-fx-gain-value>' + fxPercent + '%</output></div></div></div></div></section>' +
      '<section class="section" id="routes"><div class="wrap"><div class="section-head"><span class="num">06 / маршруты</span><h2>Что играет где</h2></div><div class="credit-list">' + routeRows + '</div><p class="meta mt-24">Трек играет с начала при входе на страницу и продолжается между страницами одного раздела. Слой — второй амбиент поверх базы: он включается сам в чтении частей 2 и 3 и в досье.</p></div></section>' +
      '<section class="section" id="sources"><div class="wrap"><div class="section-head"><span class="num">07 / кредиты</span><h2>Источники и лицензии</h2></div><div class="note"><div><p class="meta">OpenGameArt</p><p class="meta">Mixkit</p><p class="meta">Wikimedia Commons</p></div><div class="note-body"><p>Темы «Полотно» и «станция» — CC0 1.0 с OpenGameArt, авторы TinyWorlds и gmason. Интерфейсные эффекты — Mixkit Sound Effects Free License: свободно для личных и коммерческих проектов, авторы названы в кредитах. Первый набор пака — свободные записи с Wikimedia Commons; для лицензий CC BY и CC BY-SA автор указан в строке каждого файла. Перекодировка не меняет лицензий.</p></div></div></div></section>';

    var previewButton = null;
    function resetPreviewButton() {
      if (!previewButton) return;
      previewButton.textContent = "Пуск";
      previewButton.setAttribute("aria-pressed", "false");
      previewButton = null;
    }
    function stopPreview(silent) {
      if (window.SolSound && window.SolSound.previewStop) window.SolSound.previewStop();
      resetPreviewButton();
      if (!silent && window.SolSound) window.SolSound.effect("remove");
    }
    /* Уход со страницы глушит превью — файл не должен играть поверх следующей страницы. */
    window.addEventListener("pagehide", function () { stopPreview(true); });
    main.querySelectorAll("[data-play]").forEach(function (button) {
      button.addEventListener("click", function () {
        if (previewButton === button) {
          stopPreview();
          return;
        }
        stopPreview(true);
        var ss = ensureSound();
        if (!ss || !ss.previewPlay) return;
        previewButton = button;
        button.textContent = "Стоп";
        button.setAttribute("aria-pressed", "true");
        ss.effect("select");
        ss.previewPlay(button.getAttribute("data-play"), function (reason) {
          if (previewButton !== button) return;
          resetPreviewButton();
          if (reason === "error") ss.effect("error");
        });
      });
    });
    main.querySelectorAll("[data-fx]").forEach(function (button) {
      button.addEventListener("click", function () {
        var ss = ensureSound();
        if (!ss) return;
        ss.effect(button.getAttribute("data-fx"));
        button.classList.add("is-playing");
        window.setTimeout(function () { button.classList.remove("is-playing"); }, 900);
      });
    });
    /* Автопрогон: все 32 эффекта подряд с интервалом 1.2 секунды. */
    var fxFlat = [];
    soundFxGroups.forEach(function (group) {
      group.items.forEach(function (item) { fxFlat.push(item); });
    });
    var runTimer = 0;
    var lastHi = null;
    function stopFxRun() {
      if (runTimer) { window.clearInterval(runTimer); runTimer = 0; }
      if (lastHi) { lastHi.classList.remove("is-playing"); lastHi = null; }
      var runButton = main.querySelector("[data-fx-run]");
      if (runButton) {
        runButton.textContent = "Прогнать все эффекты";
        runButton.setAttribute("aria-pressed", "false");
      }
      var progress = main.querySelector("[data-fx-progress]");
      if (progress) progress.textContent = "";
    }
    var fxRunButton = main.querySelector("[data-fx-run]");
    if (fxRunButton) {
      fxRunButton.addEventListener("click", function () {
        if (runTimer) { stopFxRun(); return; }
        var ss = ensureSound();
        if (!ss) return;
        stopPreview(true);
        fxRunButton.textContent = "Стоп";
        fxRunButton.setAttribute("aria-pressed", "true");
        var progress = main.querySelector("[data-fx-progress]");
        var index = 0;
        var step = function () {
          if (index >= fxFlat.length) { stopFxRun(); ss.effect("chime"); return; }
          var item = fxFlat[index++];
          ss.effect(item[0]);
          if (lastHi) lastHi.classList.remove("is-playing");
          lastHi = main.querySelector('[data-fx="' + item[0] + '"]');
          if (lastHi) lastHi.classList.add("is-playing");
          if (progress) progress.textContent = "Играет: " + item[1] + " — " + index + " из " + fxFlat.length;
        };
        step();
        runTimer = window.setInterval(step, 1200);
      });
    }
    main.querySelectorAll("[data-scene]").forEach(function (button) {
      button.addEventListener("click", function () {
        var scene = soundScenes.filter(function (item) { return item.key === button.getAttribute("data-scene"); })[0];
        var ss = ensureSound();
        if (!scene || !ss) return;
        stopPreview(true);
        var now = main.querySelector("[data-now-playing]");
        if (button.getAttribute("aria-pressed") === "true") {
          ss.stopTrack();
          button.setAttribute("aria-pressed", "false");
          if (now) now.textContent = "Тишина — фон выключен вручную.";
        } else {
          ss.setTrack(scene.track, scene.layer);
          if (window.SolSound.getState().fonEnabled) {
            main.querySelectorAll("[data-scene]").forEach(function (b) { b.setAttribute("aria-pressed", b === button ? "true" : "false"); });
            if (now) now.textContent = "Сейчас играет: " + scene.label + ".";
          } else {
            main.querySelectorAll("[data-scene]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
            if (now) now.textContent = "Тема «" + scene.track + "» запомнена, но фон выключен тумблером.";
          }
        }
      });
    });

    function syncAmbControls() {
      var state = window.SolSound && window.SolSound.getState ? window.SolSound.getState() : null;
      if (!state) return;
      var toggle = main.querySelector("[data-amb-toggle]");
      if (toggle) {
        toggle.textContent = "Слой: " + (state.ambEnabled ? "вкл" : "выкл");
        toggle.setAttribute("aria-pressed", state.ambEnabled ? "true" : "false");
      }
      var percent = Math.round(state.ambGain * 100);
      var input = main.querySelector("[data-amb-gain]");
      if (input && input.value !== String(percent)) input.value = String(percent);
      var output = main.querySelector("[data-amb-gain-value]");
      if (output) output.textContent = percent + "%";
    }
    main.querySelectorAll("[data-amb-toggle]").forEach(function (button) {
      button.addEventListener("click", function () {
        var state = window.SolSound.getState();
        window.SolSound.setAmbEnabled(!state.ambEnabled);
        syncAmbControls();
      });
    });
    main.querySelectorAll("[data-amb-gain]").forEach(function (input) {
      input.addEventListener("input", function () {
        window.SolSound.setAmbGain(Number(input.value) / 100);
        syncAmbControls();
      });
    });
    syncAmbControls();

    /* Тумблер «Фон» и честная синхронизация сцен с реальным состоянием трека. */
    function syncScenesFromState(state) {
      var now = main.querySelector("[data-now-playing]");
      if (!state.fonEnabled) {
        main.querySelectorAll("[data-scene]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
        if (now) now.textContent = "Фон выключен тумблером.";
        return;
      }
      var matched = null;
      main.querySelectorAll("[data-scene]").forEach(function (b) {
        var scene = soundScenes.filter(function (item) { return item.key === b.getAttribute("data-scene"); })[0];
        var active = scene && scene.track === state.track && scene.layer === state.layer;
        b.setAttribute("aria-pressed", active ? "true" : "false");
        if (active) matched = scene;
      });
      if (now) {
        if (matched) now.textContent = "Сейчас играет: " + matched.label + ".";
        else if (state.track) now.textContent = "Играет тема «" + state.track + "» — кнопки сцен ниже её переключат.";
        else now.textContent = "Фон не запущен — включите сцену.";
      }
    }
    function syncFonControls() {
      var state = window.SolSound && window.SolSound.getState ? window.SolSound.getState() : null;
      if (!state) return;
      var toggle = main.querySelector("[data-fon-toggle]");
      if (toggle) {
        toggle.textContent = "Фон: " + (state.fonEnabled ? "вкл" : "выкл");
        toggle.setAttribute("aria-pressed", state.fonEnabled ? "true" : "false");
      }
      syncScenesFromState(state);
    }
    main.querySelectorAll("[data-fon-toggle]").forEach(function (button) {
      button.addEventListener("click", function () {
        window.SolSound.setFonEnabled(!window.SolSound.getState().fonEnabled);
        syncFonControls();
      });
    });
    syncFonControls();
    /* Сцена могла смениться извне (движок, микшер, другая кнопка) — стенд догоняет состояние. */
    function onSoundChange() { syncFonControls(); }
    document.addEventListener("sol:soundchange", onSoundChange);
    window.addEventListener("pagehide", function () { document.removeEventListener("sol:soundchange", onSoundChange); });

    document.title = "Аудио-стенд / Соляной протокол";
  }

  /* Питч */

  function renderPitch() {
    var m = SITE.meta;
    var p = SITE.pitch;
    var facts = p.facts.map(function (row) {
      return "<tr><th>" + esc(row.label) + "</th><td>" + esc(row.value) + "</td></tr>";
    }).join("");
    var structure = p.structure.map(function (row) {
      return "<tr><th>" + esc(row.label) + "</th><td>" + esc(row.value) + "</td></tr>";
    }).join("");
    var themes = p.themes.map(function (theme) { return "<li>" + esc(theme) + "</li>"; }).join("");
    var orientations = p.orientations.map(function (item) { return '<span class="meta">' + esc(item) + "</span>"; }).join("");
    var worldBlocks = SITE.world.blocks.map(function (block) {
      var found = findEntity(block.link);
      return '<a class="pitch-world-card" href="' + (found ? entityUrl(block.link) : "world.html") + '"><h3>' + esc(block.title) + "</h3><p>" + esc(block.text) + "</p></a>";
    }).join("");
    var rules = SITE.world.rules.map(function (rule) { return "<li>" + esc(rule) + "</li>"; }).join("");
    var synopsis = m.synopsis.full.map(function (part) {
      return '<div class="pitch-synopsis-part"><h3>' + esc(part.title) + "</h3>" + paragraphs(part.text) + "</div>";
    }).join("");

    main.innerHTML = pageHead("Для издателей / питч", "Соляной протокол", m.logline, [p.status, p.volume, p.genre]) +
      '<section class="section--tight"><div class="wrap pitch-doc">' +
        '<div class="pitch-actions"><button type="button" class="filter-toggle" data-print>Печать / PDF</button><a class="link-arrow" href="book.html">Открыть книгу</a><a class="link-arrow" href="world.html">Мир</a></div>' +
        '<div class="pitch-block pitch-letter"><p class="eyebrow">письмо редактору</p><p class="lead">' + esc(p.letter) + "</p></div>" +
        '<div class="pitch-block"><p class="eyebrow">01 / логлайн</p><p class="pitch-logline">' + esc(m.logline) + "</p></div>" +
        '<div class="pitch-block"><p class="eyebrow">02 / аннотация</p>' + paragraphs(m.annotation) + "</div>" +
        '<div class="pitch-block"><p class="eyebrow">03 / короткий синопсис</p>' + paragraphs(m.synopsis.short) + "</div>" +
        '<div class="pitch-block"><p class="eyebrow">04 / полный синопсис</p><p class="pitch-warning">Дальше спойлеры, включая финал.</p>' + synopsis + '<p class="pitch-ending">' + esc(p.endingNote) + "</p></div>" +
        '<div class="pitch-block"><p class="eyebrow">05 / структура и готовность</p><table class="id-table pitch-facts">' + structure + '</table><div class="pitch-split mt-24"><div><p class="eyebrow">готово</p><p>' + esc(p.ready) + '</p></div><div><p class="eyebrow">осталось</p><p>' + esc(p.remaining) + "</p></div></div></div>" +
        '<div class="pitch-block"><p class="eyebrow">06 / мир</p><p class="lead">' + esc(SITE.world.intro) + '</p><div class="pitch-world">' + worldBlocks + '</div><div class="pitch-rules"><p class="eyebrow">правила</p><ol>' + rules + "</ol></div></div>" +
        '<div class="pitch-block pitch-split"><div><p class="eyebrow">07 / темы</p><ul class="pitch-list">' + themes + '</ul></div><div><p class="eyebrow">аудитория</p><p>' + esc(p.audience) + '</p><div class="pitch-tags">' + orientations + "</div></div></div>" +
        '<div class="pitch-block"><p class="eyebrow">08 / позиционирование</p><p>' + esc(p.positioning) + '</p><p class="meta mt-16">' + esc(p.whyNow) + "</p></div>" +
        '<div class="pitch-block"><p class="eyebrow">09 / факты</p><table class="id-table pitch-facts">' + facts + "</table></div>" +
        '<div class="pitch-block"><p class="eyebrow">10 / автор</p><p>' + esc(p.authorLong) + '</p><div class="sub-actions"><a class="link-arrow" href="about.html">Об авторе</a></div></div>' +
        '<div class="pitch-block"><p class="eyebrow">11 / контакт</p>' + contactBlock(false) + '<p class="meta mt-16">' + esc(p.rights) + "</p></div>" +
        '<div class="pitch-actions pitch-actions--bottom"><button type="button" class="filter-toggle" data-print>Печать / PDF</button><a class="link-arrow" href="book.html">Открыть книгу</a><a class="link-arrow" href="world.html">Мир</a></div>' +
      "</div></section>" +
      seamBlock(SITE.seams.book);

    document.title = "Питч для издателей / Соляной протокол";
    main.querySelectorAll("[data-print]").forEach(function (button) {
      button.addEventListener("click", function () { window.print(); });
    });
  }

  /* Досье */

  function renderDossier() {
    var id = document.body.dataset.id || U.param("id", "");
    var found = findEntity(id);
    if (!found) {
      notFound("В архиве нет досье с таким идентификатором.");
      return;
    }
    var item = found.item;
    var kind = found.kind;
    var body = "";

    if (kind === "character") {
      body = characterDossier(item);
    } else if (kind === "location") {
      body = locationDossier(item);
    } else if (kind === "corporation") {
      body = corporationDossier(item);
    } else {
      body = thingDossier(item, kind);
    }

    main.innerHTML = body + seamBlock(item.seam);
    var dossierTitle = item.name + " / Соляной протокол";
    var dossierUrl = document.body.dataset.id
      ? "https://darkdaro.github.io/DaroSite/dossier/" + encodeURIComponent(item.id) + ".html"
      : "https://darkdaro.github.io/DaroSite/dossier.html?id=" + encodeURIComponent(item.id);
    var dossierDescription = String(item.summary || (item.bio && item.bio[0]) || SITE.meta.logline || "").replace(/\s+/g, " ").trim().slice(0, 220);
    document.title = dossierTitle;
    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute("href", dossierUrl);
    [["property", "og:url", dossierUrl], ["property", "og:title", dossierTitle], ["property", "og:description", dossierDescription], ["name", "twitter:title", dossierTitle], ["name", "twitter:description", dossierDescription]].forEach(function (tag) {
      var node = document.querySelector("meta[" + tag[0] + '="' + tag[1] + '"]');
      if (node) node.setAttribute("content", tag[2]);
    });
    var oldSchema = document.getElementById("dossier-schema");
    if (oldSchema) oldSchema.remove();
    var schemaTypes = { character: "Person", location: "Place", corporation: "Organization", implant: "Product", weapon: "Product" };
    var schemaBody = {
      "@context": "https://schema.org",
      "@type": schemaTypes[kind] || "WebPage",
      name: item.name,
      description: dossierDescription,
      url: dossierUrl,
      inLanguage: "ru"
    };
    if (kind === "character" && item.role) schemaBody.jobTitle = item.role;
    if (kind === "corporation" && item.motto) schemaBody.slogan = item.motto;
    if ((kind === "implant" || kind === "weapon") && item.maker) schemaBody.brand = { "@type": "Brand", name: item.maker };
    var dossierSchema = document.createElement("script");
    dossierSchema.type = "application/ld+json";
    dossierSchema.id = "dossier-schema";
    dossierSchema.textContent = JSON.stringify(schemaBody);
    document.head.appendChild(dossierSchema);
  }

  function dossierHead(title, eyebrow, aliases, visual, meta) {
    return '<div class="wrap"><header class="dossier-head"><div><p class="eyebrow">' + esc(eyebrow) + "</p><h1>" + esc(title) + "</h1>" +
      (aliases ? '<p class="aliases">' + esc(aliases) + "</p>" : "") +
      (meta ? '<div class="page-head-meta">' + meta.map(function (line) { return '<span class="meta">' + esc(line) + "</span>"; }).join("") + "</div>" : "") +
      "</div><div class=\"dossier-portrait\">" + visual + "</div></header></div>";
  }

  function characterDossier(item) {
    var visual = item.portrait
      ? U.plate(item.portrait, { alt: item.name, cls: "plate--tall", focus: item.focus, sizes: "(max-width: 900px) 70vw, 360px", loading: "eager" }) + '<p class="meta">' + esc(item.portraitNote || "демонстрационный портрет") + "</p>"
      : '<span class="plate plate--tall portrait-fallback"><span class="pf-mark">' + esc(initials(item.name)) + '</span><span class="pf-label">портрет не открыт</span></span><p class="meta">' + esc(item.portraitNote || "лицо не фиксируется") + "</p>";
    var relations = item.relations.map(function (rel) {
      return '<a class="relation-row" href="' + entityUrl(rel.id) + '"><span class="rel-name">' + esc(entityName(rel.id)) + '</span><span class="rel-role">' + esc(rel.role) + "</span></a>";
    }).join("");
    var implants = item.implants.map(function (implantId) {
      var implant = findImplant(implantId);
      return implant ? '<a class="relation-row" href="' + U.dossierUrl(implant.id) + '"><span class="rel-name">' + esc(implant.name) + '</span><span class="rel-role">' + esc(implant.cls) + "</span></a>" : "";
    }).join("");
    return crumbs([{ label: "Мир", href: "world.html" }, { label: "Персонажи", href: "characters.html" }, { label: item.name, href: "#" }]) +
      dossierHead(item.name, "Досье / персонаж", item.aliases, visual, [item.role, item.faction, item.status, "глава " + item.firstChapter]) +
      '<div class="wrap dossier-body"><div class="dossier-main">' + item.bio.map(function (text) { return "<p>" + esc(text) + "</p>"; }).join("") +
        '<p class="quote">«' + esc(item.quote) + "»</p>" +
        '<div class="sub-actions"><a class="link-arrow" href="chapter.html?n=' + item.firstChapter + '">Первое появление</a><a class="link-arrow" href="characters.html">Все персонажи</a>' + voiceButton("character", item.id) + '</div></div>' +
      '<aside class="dossier-aside"><table class="id-table"><tr><th>Возраст</th><td>' + esc(item.age) + '</td></tr><tr><th>Фракция</th><td>' + esc(item.faction) + '</td></tr><tr><th>Статус</th><td>' + esc(item.status) + '</td></tr><tr><th>Метки</th><td>' + esc((item.tags || []).join(", ")) + "</td></tr></table>" +
        '<h2 class="aside-title">Связи</h2><div class="relation-list">' + relations + "</div>" +
        (implants ? '<h2 class="aside-title">Имплантаты</h2><div class="relation-list">' + implants + "</div>" : "") +
        '<h2 class="aside-title">Слой 2</h2><p class="seam">' + esc(item.seam) + "</p></aside></div>";
  }

  function locationDossier(item) {
    var visual = U.plate(item.img, { alt: item.name, cls: "plate--wide", focus: item.focus, sizes: "(max-width: 900px) 70vw, 360px", loading: "eager" }) + '<p class="meta">пластина / ' + esc(item.img) + "</p>";
    var relations = item.related.map(function (relId) {
      return '<a class="relation-row" href="' + entityUrl(relId) + '"><span class="rel-name">' + esc(entityName(relId)) + '</span><span class="rel-role">связь</span></a>';
    }).join("");
    return crumbs([{ label: "Мир", href: "world.html" }, { label: "Локации", href: "locations.html" }, { label: item.name, href: "#" }]) +
      dossierHead(item.name, "Досье / локация", item.summary, visual, [item.tier, item.control, item.access, item.status]) +
      '<div class="wrap dossier-body"><div class="dossier-main">' + item.bio.map(function (text) { return "<p>" + esc(text) + "</p>"; }).join("") +
        '<h2>Опасности</h2><p>' + esc(item.hazards) + '</p><div class="sub-actions"><a class="link-arrow" href="locations.html">Все локации</a><a class="link-arrow" href="world.html">Разрез города</a>' + voiceButton("location", item.id) + '</div></div>' +
      '<aside class="dossier-aside"><table class="id-table"><tr><th>Тип</th><td>' + esc(item.tier) + '</td></tr><tr><th>Контроль</th><td>' + esc(item.control) + '</td></tr><tr><th>Доступ</th><td>' + esc(item.access) + '</td></tr><tr><th>Статус</th><td>' + esc(item.status) + '</td></tr><tr><th>Первая глава</th><td><a class="link" href="' + U.chapterUrl(item.firstChapter) + '">' + item.firstChapter + "</a></td></tr></table>" +
        '<h2 class="aside-title">Связи</h2><div class="relation-list">' + relations + '</div><h2 class="aside-title">Слой 2</h2><p class="seam">' + esc(item.seam) + "</p></aside></div>";
  }

  function corporationDossier(item) {
    var visual = '<span class="org-seal org-seal--large" aria-hidden="true">' + esc(initials(item.name)) + '</span><p class="meta">устав / ' + esc(item.founded) + "</p>";
    var relations = item.related.map(function (relId) {
      return '<a class="relation-row" href="' + entityUrl(relId) + '"><span class="rel-name">' + esc(entityName(relId)) + '</span><span class="rel-role">связь</span></a>';
    }).join("");
    return crumbs([{ label: "Мир", href: "world.html" }, { label: "Организации", href: "corporations.html" }, { label: item.name, href: "#" }]) +
      dossierHead(item.name, "Досье / организация", item.motto, visual, [item.sector, item.status, item.founded]) +
      '<div class="wrap dossier-body"><div class="dossier-main">' + item.bio.map(function (text) { return "<p>" + esc(text) + "</p>"; }).join("") +
        '<p class="quote">«' + esc(item.motto) + "»</p>" + '<div class="sub-actions"><a class="link-arrow" href="corporations.html">Все организации</a>' + voiceButton("corporation", item.id) + '</div></div>' +
      '<aside class="dossier-aside"><table class="id-table"><tr><th>Сфера</th><td>' + esc(item.sector) + '</td></tr><tr><th>Статус</th><td>' + esc(item.status) + '</td></tr><tr><th>Основано</th><td>' + esc(item.founded) + '</td></tr><tr><th>Владения</th><td>' + esc(item.holdings) + "</td></tr></table>" +
        '<h2 class="aside-title">Связи</h2><div class="relation-list">' + relations + '</div><h2 class="aside-title">Слой 2</h2><p class="seam">' + esc(item.seam) + "</p></aside></div>";
  }

  function thingDossier(item, kind) {
    var isImplant = kind === "implant";
    var visual = '<span class="dossier-scheme"><span class="ds-mark">' + esc(initials(item.name)) + '</span><span class="ds-label">' + (isImplant ? "схема имплантата" : "схема вооружения") + '</span><span class="ds-code">' + esc(item.id) + "</span></span>";
    var relations = item.related.map(function (relId) {
      return '<a class="relation-row" href="' + entityUrl(relId) + '"><span class="rel-name">' + esc(entityName(relId)) + '</span><span class="rel-role">связь</span></a>';
    }).join("");
    var chapters = item.chapters.map(function (n) { return '<a class="link-quiet" href="' + U.chapterUrl(n) + '">' + n + "</a>"; }).join(", ");
    var specs = [
      ["Что делает", item.effect],
      ["Цена", item.cost],
      ["Предел", item.limit],
      ["Сбой", item.failure]
    ].map(function (row) {
      return '<div class="spec-card"><h3>' + esc(row[0]) + '</h3><p>' + esc(row[1]) + "</p></div>";
    }).join("");
    return crumbs([{ label: "Мир", href: "world.html" }, { label: isImplant ? "Имплантаты" : "Вооружение", href: isImplant ? "implants.html" : "weapons.html" }, { label: item.name, href: "#" }]) +
      dossierHead(item.name, "Досье / " + (isImplant ? "имплантат" : "вооружение"), item.summary, visual, [item.cls, item.maker, item.legality]) +
      '<div class="wrap dossier-body"><div class="dossier-main">' + paragraphs(item.bio) + '<p class="quote">' + esc(item.summary) + '</p><div class="spec-grid">' + specs + '</div><div class="sub-actions"><a class="link-arrow" href="' + (isImplant ? "implants.html" : "weapons.html") + '">Весь каталог</a>' + voiceButton(kind, item.id) + '</div></div>' +
      '<aside class="dossier-aside"><table class="id-table"><tr><th>Класс</th><td>' + esc(item.cls) + '</td></tr><tr><th>Производитель</th><td>' + esc(item.maker) + '</td></tr><tr><th>Статус</th><td>' + esc(item.legality) + "</td></tr><tr><th>" + (isImplant ? "Риск" : "Боеприпас") + "</th><td>" + esc(isImplant ? item.risk : item.ammo) + '</td></tr><tr><th>Главы</th><td>' + chapters + "</td></tr></table>" +
        '<h2 class="aside-title">Связи</h2><div class="relation-list">' + relations + '</div><h2 class="aside-title">Слой 2</h2><p class="seam">' + esc(item.seam) + "</p></aside></div>";
  }

  function mapLabel(item) {
    var point = item.map || { x: 0, y: 0 };
    if (item.id === "salt-fields") return { x: point.x, y: 542, anchor: "middle" };
    if (point.x > 900) return { x: point.x - 30, y: point.y + 4, anchor: "end" };
    return { x: point.x + 30, y: point.y + 4, anchor: "start" };
  }

  function mapLinks(items) {
    var edges = [];
    for (var i = 0; i < items.length; i++) {
      for (var j = i + 1; j < items.length; j++) {
        var a = items[i];
        var b = items[j];
        if (!a.map || !b.map) continue;
        var shared = (a.related || []).filter(function (id) {
          return (b.related || []).indexOf(id) !== -1;
        });
        if (!shared.length) continue;
        edges.push({ a: a.id, b: b.id, shared: shared.map(entityName) });
      }
    }
    return edges;
  }

  function mapLinkGeometry(edge) {
    var a = findLocation(edge.a);
    var b = findLocation(edge.b);
    if (!a || !b || !a.map || !b.map) return null;
    var x1 = a.map.x;
    var y1 = a.map.y;
    var x2 = b.map.x;
    var y2 = b.map.y;
    var dx = x2 - x1;
    var dy = y2 - y1;
    var dist = Math.sqrt(dx * dx + dy * dy) || 1;
    var bend = Math.min(48, Math.max(22, dist * 0.16));
    var nx = -dy / dist;
    var ny = dx / dist;
    var cx = (x1 + x2) / 2 + nx * bend;
    var cy = (y1 + y2) / 2 + ny * bend;
    return {
      d: "M" + x1 + " " + y1 + " Q " + cx.toFixed(1) + " " + cy.toFixed(1) + " " + x2 + " " + y2,
      lx: ((x1 + 2 * cx + x2) / 4 + nx * 12).toFixed(1),
      ly: ((y1 + 2 * cy + y2) / 4 + ny * 12).toFixed(1)
    };
  }

  function mapLink(edge) {
    var a = findLocation(edge.a);
    var b = findLocation(edge.b);
    var geometry = mapLinkGeometry(edge);
    if (!a || !b || !geometry) return "";
    var label = edge.shared.join(", ");
    return '<g class="map-link" data-link-a="' + esc(a.id) + '" data-link-b="' + esc(b.id) + '">' +
      '<title>' + esc(a.name + " / " + b.name + ": " + label) + '</title>' +
      '<path class="map-link-line" d="' + geometry.d + '"></path>' +
      '<path class="map-link-flow" d="' + geometry.d + '"></path>' +
      '<text class="map-link-label" x="' + geometry.lx + '" y="' + geometry.ly + '">' + esc(label) + '</text>' +
      '</g>';
  }

  function mapMarker(item, index) {
    var point = item.map || { x: 0, y: 0 };
    var label = mapLabel(item);
    var group = item.group || "tier";
    var labelWidth = Math.max(46, item.name.length * 8.6 + 16);
    var hitX = label.anchor === "middle" ? label.x - labelWidth / 2 : label.anchor === "end" ? label.x - labelWidth : label.x;
    var minX = Math.min(point.x - 22, hitX);
    var maxX = Math.max(point.x + 22, hitX + labelWidth);
    var minY = Math.min(point.y - 22, label.y - 18);
    var maxY = Math.max(point.y + 22, label.y + 12);
    return '<g class="map-node map-node--' + esc(group) + '" data-map-id="' + esc(item.id) + '" role="button" tabindex="0" aria-pressed="false" aria-label="' + esc(item.name + ", " + item.tier) + '">' +
      '<title>' + esc(item.name + ": " + item.summary) + '</title>' +
      '<rect class="map-node-hit" x="' + minX.toFixed(1) + '" y="' + minY.toFixed(1) + '" width="' + (maxX - minX).toFixed(1) + '" height="' + (maxY - minY).toFixed(1) + '"></rect>' +
      '<circle class="map-node-halo" cx="' + point.x + '" cy="' + point.y + '" r="26"></circle>' +
      '<circle class="map-node-ring" cx="' + point.x + '" cy="' + point.y + '" r="14"></circle>' +
      '<text class="map-node-mark" x="' + point.x + '" y="' + (point.y + 3.5) + '">' + pad(index + 1) + '</text>' +
      '<text class="map-node-label" x="' + label.x + '" y="' + label.y + '" text-anchor="' + label.anchor + '">' + esc(item.name) + '</text>' +
      '</g>';
  }

  function mapPanel(item, links) {
    var groupLabel = item.group === "tier" ? "ярус" : item.group === "bottom" ? "дно" : "слой";
    var eyebrow = "Локация / " + groupLabel;
    var statusKey = /^(открыт|везде)/.test(norm(item.status)) ? "live" : /^скрыт/.test(norm(item.status)) ? "hidden" : "closed";
    var linked = [];
    links.forEach(function (edge) {
      if (edge.a !== item.id && edge.b !== item.id) return;
      var otherId = edge.a === item.id ? edge.b : edge.a;
      var other = findLocation(otherId);
      if (other) linked.push({ item: other, shared: edge.shared });
    });
    var linkedHTML = linked.map(function (entry) {
      return '<button type="button" class="map-link-row" data-map-jump="' + esc(entry.item.id) + '">' +
        '<span class="map-link-dot map-link-dot--' + esc(entry.item.group) + '"></span>' +
        '<span class="map-link-name">' + esc(entry.item.name) + '</span>' +
        '<span class="map-link-shared">' + esc(entry.shared.join(", ")) + '</span>' +
        '</button>';
    }).join("");
    var relatedHTML = (item.related || []).map(function (id) {
      var found = findEntity(id);
      if (!found) return "";
      return '<a class="map-related-chip" href="' + U.dossierUrl(id) + '">' +
        '<span class="map-related-name">' + esc(found.item.name) + '</span>' +
        '<span class="map-related-kind">' + esc(entityKindLabel(found.kind).toLowerCase()) + '</span>' +
        '</a>';
    }).filter(Boolean).join("");
    var cover = item.img ? '<span class="map-panel-cover">' + U.img(item.img, { alt: item.name, focus: item.focus, loading: "eager", sizes: "(max-width: 980px) 100vw, 320px" }) +
      '<span class="map-panel-cover-tag">' + esc(item.tier) + '</span></span>' : "";
    return cover +
      '<p class="eyebrow map-panel-eyebrow map-panel-eyebrow--' + esc(item.group) + '">' + esc(eyebrow) + '</p>' +
      '<div class="map-panel-head"><h2>' + esc(item.name) + '</h2><span class="map-panel-status map-panel-status--' + statusKey + '">' + esc(item.status) + '</span></div>' +
      '<p class="map-panel-summary">' + esc(item.summary) + '</p>' +
      '<dl class="map-facts">' +
        '<div><dt>Контроль</dt><dd>' + esc(item.control) + '</dd></div>' +
        '<div><dt>Доступ</dt><dd>' + esc(item.access) + '</dd></div>' +
        '<div><dt>Впервые</dt><dd><a class="link-quiet" href="' + U.chapterUrl(item.firstChapter) + '">Глава ' + item.firstChapter + '</a></dd></div>' +
      '</dl>' +
      '<p class="map-hazard"><span>Угроза</span>' + esc(item.hazards) + '</p>' +
      '<div class="map-panel-links"><p class="meta">Связи на карте</p>' +
        (linkedHTML ? '<div class="map-link-list">' + linkedHTML + '</div>' : '<p class="meta map-link-empty">Общих досье с другими точками нет.</p>') +
      '</div>' +
      (relatedHTML ? '<div class="map-panel-related"><p class="meta">Досье рядом</p><div class="map-related-list">' + relatedHTML + '</div></div>' : '') +
      '<div class="map-panel-actions"><a class="link-arrow" href="' + U.dossierUrl(item.id) + '">Открыть досье</a></div>';
  }

  function renderMap() {
    var items = SITE.locations.slice();
    var links = mapLinks(items);
    var groups = { all: items.length, tier: 0, bottom: 0, layer: 0 };
    items.forEach(function (item) { groups[item.group] = (groups[item.group] || 0) + 1; });
    var markers = items.map(function (item, i) { return mapMarker(item, i); }).join("");
    var linkMarkup = links.map(mapLink).join("");
    var list = items.map(function (item, i) {
      return '<button type="button" class="map-list-item map-list-item--' + esc(item.group) + '" data-map-id="' + esc(item.id) + '" aria-pressed="false">' +
        '<span class="num">' + pad(i + 1) + '</span>' +
        '<span class="map-list-name">' + esc(item.name) + '</span>' +
        '<span class="meta">' + esc(item.tier) + '</span>' +
        '</button>';
    }).join("");
    var svg = [
      '<svg viewBox="0 0 1200 690" role="group" aria-label="Схематический разрез Кассия: Полотно, верхний ярус, мокрый квартал, дамба, порт, дно и соляные поля">',
      '<defs>',
      '<linearGradient id="map-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07101f"/><stop offset=".55" stop-color="#040810"/><stop offset="1" stop-color="#02040a"/></linearGradient>',
      '<linearGradient id="map-layer2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="rgba(61,123,255,.18)"/><stop offset=".55" stop-color="rgba(95,251,241,.04)"/><stop offset="1" stop-color="rgba(255,46,136,.12)"/></linearGradient>',
      '<linearGradient id="map-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a2334"/><stop offset=".45" stop-color="#061522"/><stop offset="1" stop-color="#02050c"/></linearGradient>',
      '<linearGradient id="map-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1a2b"/><stop offset="1" stop-color="#050c17"/></linearGradient>',
      '<pattern id="map-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="rgba(95,251,241,.055)" stroke-width="1"/></pattern>',
      '<pattern id="map-windows" width="16" height="18" patternUnits="userSpaceOnUse"><rect x="3" y="4" width="4" height="3" fill="rgba(95,251,241,.42)"/><rect x="10" y="11" width="3" height="2" fill="rgba(255,46,136,.42)"/></pattern>',
      '<pattern id="map-hatch" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9 9 0" stroke="rgba(198,255,74,.10)" stroke-width="1"/></pattern>',
      '<pattern id="map-salt" width="24" height="19" patternUnits="userSpaceOnUse"><rect x="3" y="3" width="18" height="13" fill="rgba(233,246,251,.05)" stroke="rgba(233,246,251,.22)"/></pattern>',
      '</defs>',
      '<rect width="1200" height="690" fill="url(#map-sky)"/>',
      '<rect width="1200" height="690" fill="url(#map-grid)"/>',
      '<rect width="1200" height="122" fill="url(#map-layer2)"/>',
      '<rect y="122" width="1200" height="148" fill="rgba(95,251,241,.025)"/>',
      '<rect y="270" width="1200" height="160" fill="rgba(255,46,136,.018)"/>',
      '<rect y="430" width="1200" height="112" fill="url(#map-water)"/>',
      '<path d="M0 122H1200" stroke="rgba(95,251,241,.3)" stroke-dasharray="4 8"/>',
      '<path d="M0 270H1200" stroke="rgba(95,251,241,.12)"/>',
      '<path d="M0 430H1200" stroke="rgba(95,251,241,.5)"/>',
      '<path d="M0 438H1200" stroke="rgba(95,251,241,.12)"/>',
      '<g class="map-decor" aria-hidden="true">',
      '<text x="24" y="34" class="map-band-label map-band-label--layer">СЛОЙ 2 / ПОЛОТНО</text>',
      '<text x="24" y="148" class="map-band-label">ВЕРХНИЙ ЯРУС</text>',
      '<text x="24" y="286" class="map-band-label">МОКРЫЙ КВАРТАЛ</text>',
      '<text x="24" y="452" class="map-band-label map-band-label--water">ДАМБА / ВОДА</text>',
      '<text x="24" y="548" class="map-band-label map-band-label--bottom">ДНО / ТОННЕЛИ</text>',
      '<text x="1176" y="34" text-anchor="end" class="map-band-label">КАССИЙ / СЕКТОР 04</text>',
      '<text x="1176" y="50" text-anchor="end" class="map-band-sub">10 МЕТОК / 5 УРОВНЕЙ</text>',
      '<path d="M14 44V14H44 M1186 14H1156V44 M14 646V676H44 M1186 676H1156V646" fill="none" stroke="rgba(95,251,241,.32)"/>',
      '<path d="M360 44 420 76 470 36 520 80 578 42 636 78 700 44 M420 76 470 108 520 80 582 108 636 78 M470 36 520 80 578 42" fill="none" stroke="rgba(255,46,136,.28)" stroke-width="1"/>',
      '<g fill="rgba(95,251,241,.55)"><circle cx="360" cy="44" r="1.8"/><circle cx="420" cy="76" r="1.8"/><circle cx="470" cy="36" r="1.8"/><circle cx="520" cy="80" r="2.2"/><circle cx="578" cy="42" r="1.8"/><circle cx="636" cy="78" r="1.8"/><circle cx="700" cy="44" r="1.8"/><circle cx="470" cy="108" r="1.5"/><circle cx="582" cy="108" r="1.5"/></g>',
      '<ellipse cx="520" cy="80" rx="236" ry="48" fill="none" stroke="rgba(255,46,136,.16)" stroke-dasharray="2 7"/>',
      '<ellipse cx="520" cy="80" rx="168" ry="34" fill="none" stroke="rgba(95,251,241,.12)" stroke-dasharray="2 7"/>',
      '<rect x="214" y="32" width="52" height="86" fill="url(#map-stone)" stroke="rgba(95,251,241,.28)"/>',
      '<path d="M222 46H258 M222 58H258 M222 70H258 M222 82H258 M222 94H258 M222 106H258" stroke="rgba(95,251,241,.16)"/>',
      '<rect x="235" y="24" width="10" height="8" fill="rgba(255,46,136,.5)"/>',
      '<g fill="url(#map-stone)" stroke="rgba(95,251,241,.24)">',
      '<rect x="176" y="196" width="32" height="54" stroke="rgba(95,251,241,.14)"/>',
      '<rect x="216" y="146" width="48" height="104"/>',
      '<rect x="272" y="120" width="46" height="130"/>',
      '<rect x="326" y="162" width="62" height="88"/>',
      '<rect x="396" y="188" width="44" height="62"/>',
      '<rect x="448" y="152" width="40" height="98"/>',
      '<rect x="498" y="190" width="30" height="60" stroke="rgba(95,251,241,.16)"/>',
      '</g>',
      '<path d="M295 120V92 M295 102H311" stroke="rgba(255,46,136,.6)"/>',
      '<g fill="url(#map-windows)" opacity=".9"><rect x="216" y="146" width="48" height="104"/><rect x="272" y="120" width="46" height="130"/><rect x="326" y="162" width="62" height="88"/><rect x="396" y="188" width="44" height="62"/><rect x="448" y="152" width="40" height="98"/></g>',
      '<g fill="url(#map-stone)" stroke="rgba(95,251,241,.2)">',
      '<rect x="404" y="320" width="44" height="110"/>',
      '<rect x="456" y="292" width="52" height="138"/>',
      '<rect x="516" y="318" width="34" height="112"/>',
      '<rect x="558" y="298" width="52" height="132"/>',
      '<rect x="618" y="312" width="46" height="118"/>',
      '<rect x="672" y="282" width="52" height="148"/>',
      '<rect x="732" y="292" width="54" height="138"/>',
      '<rect x="794" y="314" width="48" height="116"/>',
      '<rect x="850" y="326" width="40" height="104"/>',
      '</g>',
      '<g fill="url(#map-windows)" opacity=".78"><rect x="404" y="320" width="44" height="110"/><rect x="456" y="292" width="52" height="138"/><rect x="516" y="318" width="34" height="112"/><rect x="558" y="298" width="52" height="132"/><rect x="618" y="312" width="46" height="118"/><rect x="672" y="282" width="52" height="148"/><rect x="732" y="292" width="54" height="138"/><rect x="794" y="314" width="48" height="116"/><rect x="850" y="326" width="40" height="104"/></g>',
      '<path d="M568 310V346 M584 310V332 M744 330H768 M756 318V350 M822 322V352" stroke="rgba(255,46,136,.5)"/>',
      '<g stroke="rgba(95,251,241,.14)"><path d="M430 280l-10 22M470 268l-10 22M520 282l-10 22M620 274l-10 22M690 276l-10 22M812 288l-10 22M868 300l-10 22"/></g>',
      '<path d="M126 478 158 244 204 244 238 478Z" fill="url(#map-stone)" stroke="rgba(255,46,136,.65)" stroke-width="1.4"/>',
      '<path d="M136 466 164 258 198 258 228 466" fill="none" stroke="rgba(95,251,241,.28)"/>',
      '<path d="M158 244 181 216 204 244" fill="none" stroke="rgba(255,46,136,.65)" stroke-width="1.4"/>',
      '<path d="M150 330H214 M146 370H220 M142 410H226" stroke="rgba(95,251,241,.24)"/>',
      '<path d="M226 470V336" stroke="rgba(95,251,241,.4)" stroke-dasharray="3 6"/>',
      '<path d="M232 478H268" stroke="rgba(95,251,241,.34)"/>',
      '<rect x="790" y="456" width="250" height="20" fill="url(#map-stone)" stroke="rgba(95,251,241,.34)"/>',
      '<path d="M838 456V354H906 M906 354V384 M862 374H906 M838 388H876" fill="none" stroke="rgba(95,251,241,.34)"/>',
      '<path d="M838 354 838 336 906 354" fill="none" stroke="rgba(255,46,136,.5)"/>',
      '<path d="M966 456V372H1018 M1018 372V398 M980 388H1018" fill="none" stroke="rgba(95,251,241,.3)"/>',
      '<path d="M966 372 966 356 1018 372" fill="none" stroke="rgba(255,46,136,.42)"/>',
      '<g stroke="rgba(95,251,241,.22)"><rect x="886" y="432" width="34" height="24" fill="rgba(255,46,136,.12)"/><rect x="922" y="442" width="34" height="14" fill="rgba(61,123,255,.18)"/><rect x="958" y="428" width="34" height="28" fill="rgba(198,255,74,.10)"/></g>',
      '<path d="M60 496h42 M130 510h58 M620 512h40 M740 500h54 M820 514h60 M1000 502h46 M1090 516h54" stroke="rgba(95,251,241,.16)"/>',
      '<rect x="320" y="526" width="840" height="128" fill="rgba(2,5,11,.72)" stroke="rgba(95,251,241,.2)"/>',
      '<rect x="320" y="654" width="840" height="12" fill="url(#map-hatch)"/>',
      '<path d="M352 612H622 M352 640H622" stroke="rgba(95,251,241,.22)"/>',
      '<path d="M374 606v12 M408 606v12 M442 606v12 M476 606v12 M510 606v12 M544 606v12 M578 606v12 M612 606v12" stroke="rgba(95,251,241,.12)"/>',
      '<path d="M486 638V606Q486 558 540 558Q594 558 594 606V638" fill="rgba(95,251,241,.04)" stroke="rgba(95,251,241,.28)"/>',
      '<path d="M498 638V608Q498 570 540 570Q582 570 582 608V638" fill="none" stroke="rgba(255,46,136,.28)" stroke-dasharray="3 5"/>',
      '<g fill="rgba(8,18,30,.9)" stroke="rgba(255,46,136,.35)"><path d="M748 634V584l12-8 10 8v-14h16v64Z"/><path d="M790 634V602l9-6v-18l12 7v49Z"/><path d="M818 634V576l14 8 12-9 10 12v47Z"/><path d="M858 634V610l8-5 8 5v24Z"/></g>',
      '<path d="M738 642H884" stroke="rgba(255,46,136,.45)" stroke-dasharray="2 5"/>',
      '<rect x="946" y="526" width="214" height="128" fill="none" stroke="rgba(233,246,251,.10)"/>',
      '<rect x="954" y="552" width="184" height="94" fill="url(#map-salt)" stroke="rgba(233,246,251,.16)"/>',
      '<path d="M954 600H1138 M1000 552V646 M1046 552V646 M1092 552V646" stroke="rgba(233,246,251,.16)"/>',
      '</g>',
      '<g class="map-links">' + linkMarkup + '</g>',
      '<g class="map-nodes">' + markers + '</g>',
      '</svg>'
    ].join("");

    main.innerHTML = pageHead("Мир / карта", "Разрез Кассия", "Десять локаций на пяти уровнях: от Полотна до соляных полей. Нажмите на метку, чтобы открыть досье и увидеть общие связи.", [items.length + " локаций", "5 уровней", links.length + " " + U.plural(links.length, ["связь", "связи", "связей"])]) +
      '<section class="section--tight"><div class="wrap">' +
        '<div class="map-toolbar"><div class="map-filters" role="group" aria-label="Фильтр карты">' +
          '<button type="button" class="map-filter" data-map-filter="all" aria-pressed="true">Все <span class="map-filter-count">' + groups.all + '</span></button>' +
          '<button type="button" class="map-filter" data-map-filter="tier" aria-pressed="false">Ярусы <span class="map-filter-count">' + groups.tier + '</span></button>' +
          '<button type="button" class="map-filter" data-map-filter="bottom" aria-pressed="false">Дно <span class="map-filter-count">' + groups.bottom + '</span></button>' +
          '<button type="button" class="map-filter" data-map-filter="layer" aria-pressed="false">Слой <span class="map-filter-count">' + groups.layer + '</span></button>' +
        '</div><p class="meta">Нажмите на метку: общие связи подсветятся.</p></div>' +
        '<p class="meta map-mobile-note">Схему можно листать по горизонтали.</p>' +
        '<div class="map-layout"><div class="map-canvas" tabindex="0" aria-label="Схема города, можно прокручивать по горизонтали">' + svg + '</div><div class="map-panel" id="map-panel" aria-live="polite"></div></div>' +
        '<div class="map-list" aria-label="Локации на карте">' + list + '</div>' +
        '<p class="meta mt-24">Схема не в масштабе. <a class="link-quiet" href="locations.html">Все локации</a></p>' +
      '</div></section>' + seamBlock(SITE.seams.map);

    var panel = document.getElementById("map-panel");
    var nodeElements = Array.prototype.slice.call(main.querySelectorAll(".map-node"));
    var listElements = Array.prototype.slice.call(main.querySelectorAll(".map-list-item"));
    var linkElements = Array.prototype.slice.call(main.querySelectorAll(".map-link"));
    var filterButtons = Array.prototype.slice.call(main.querySelectorAll("[data-map-filter]"));
    var currentId = "upper-tier";
    var currentGroup = "all";

    function select(id) {
      var item = findLocation(id);
      if (!item || !panel) return;
      currentId = id;
      panel.innerHTML = mapPanel(item, links);
      var neighbors = {};
      links.forEach(function (edge) {
        if (edge.a === id) neighbors[edge.b] = true;
        if (edge.b === id) neighbors[edge.a] = true;
      });
      nodeElements.forEach(function (node) {
        var nodeId = node.getAttribute("data-map-id");
        node.setAttribute("aria-pressed", nodeId === id ? "true" : "false");
        node.classList.toggle("is-dim", nodeId !== id && !neighbors[nodeId]);
        node.classList.toggle("is-neighbor", !!neighbors[nodeId] && nodeId !== id);
      });
      listElements.forEach(function (button) {
        button.setAttribute("aria-pressed", button.getAttribute("data-map-id") === id ? "true" : "false");
      });
      linkElements.forEach(function (link) {
        var active = link.getAttribute("data-link-a") === id || link.getAttribute("data-link-b") === id;
        link.classList.toggle("is-active", active);
        link.classList.toggle("is-dim", !active);
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-map-jump]"), function (button) {
        button.addEventListener("click", function () {
          var targetId = button.getAttribute("data-map-jump");
          var target = findLocation(targetId);
          if (target && currentGroup !== "all" && target.group !== currentGroup) applyMapFilter("all");
          select(targetId);
        });
      });
      revealMapNode(id);
    }

    function revealMapNode(id) {
      var canvas = main.querySelector(".map-canvas");
      var svg = canvas && canvas.querySelector("svg");
      var item = findLocation(id);
      if (!canvas || !svg || !item || !item.map || canvas.scrollWidth <= canvas.clientWidth + 1) return;
      var scale = svg.getBoundingClientRect().width / 1200;
      var x = item.map.x * scale;
      var pad = 40;
      if (x >= canvas.scrollLeft + pad && x <= canvas.scrollLeft + canvas.clientWidth - pad) return;
      var max = canvas.scrollWidth - canvas.clientWidth;
      canvas.scrollLeft = Math.max(0, Math.min(max, x - canvas.clientWidth / 2));
    }

    function applyMapFilter(group) {
      currentGroup = group;
      var visible = {};
      filterButtons.forEach(function (button) {
        button.setAttribute("aria-pressed", button.getAttribute("data-map-filter") === group ? "true" : "false");
      });
      items.forEach(function (item) {
        var show = group === "all" || item.group === group;
        visible[item.id] = show;
        nodeElements.forEach(function (node) {
          if (node.getAttribute("data-map-id") === item.id) node.classList.toggle("is-hidden", !show);
        });
        listElements.forEach(function (button) {
          if (button.getAttribute("data-map-id") !== item.id) return;
          button.hidden = !show;
          button.classList.toggle("is-hidden", !show);
        });
      });
      linkElements.forEach(function (link) {
        var show = !!visible[link.getAttribute("data-link-a")] && !!visible[link.getAttribute("data-link-b")];
        link.classList.toggle("is-hidden", !show);
      });
      if (!visible[currentId]) {
        var first = items.find(function (item) { return visible[item.id]; });
        if (first) select(first.id);
      }
    }

    nodeElements.concat(listElements).forEach(function (node) {
      node.addEventListener("click", function () { select(node.getAttribute("data-map-id")); });
      node.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          select(node.getAttribute("data-map-id"));
        }
      });
    });
    filterButtons.forEach(function (button) {
      button.addEventListener("click", function () { applyMapFilter(button.getAttribute("data-map-filter")); });
    });
    select("upper-tier");
    var mapCanvas = main.querySelector(".map-canvas");
    var mapSvg = mapCanvas && mapCanvas.querySelector("svg");
    if (mapCanvas && mapSvg && mapCanvas.scrollWidth > mapCanvas.clientWidth + 1) {
      var start = findLocation(currentId);
      if (start && start.map) {
        var scale = mapSvg.getBoundingClientRect().width / 1200;
        var maxScroll = mapCanvas.scrollWidth - mapCanvas.clientWidth;
        mapCanvas.scrollLeft = Math.max(0, Math.min(maxScroll, start.map.x * scale - mapCanvas.clientWidth / 2));
      }
    }
  }

  function graphEdges() {
    var byId = {};
    SITE.characters.forEach(function (item) { byId[item.id] = item; });
    var pairs = {};
    var edges = [];
    SITE.characters.forEach(function (item) {
      (item.relations || []).forEach(function (relation) {
        var target = byId[relation.id];
        if (!target || target.id === item.id) return;
        var key = [item.id, target.id].sort().join("|");
        if (!pairs[key]) {
          pairs[key] = { a: item.id, b: target.id, roles: {} };
          edges.push(pairs[key]);
        }
        pairs[key].roles[item.id] = relation.role;
      });
    });
    return edges;
  }

  function graphDegrees(edges) {
    var degrees = {};
    edges.forEach(function (edge) {
      degrees[edge.a] = (degrees[edge.a] || 0) + 1;
      degrees[edge.b] = (degrees[edge.b] || 0) + 1;
    });
    return degrees;
  }

  function graphNodeRadius(degree) {
    return 20 + Math.min(12, (degree || 0) * 1.4);
  }

  function graphGeometry(edge) {
    var a = findCharacter(edge.a);
    var b = findCharacter(edge.b);
    if (!a || !b || !a.graph || !b.graph) return null;
    var x1 = a.graph.x;
    var y1 = a.graph.y;
    var x2 = b.graph.x;
    var y2 = b.graph.y;
    var dx = x2 - x1;
    var dy = y2 - y1;
    var dist = Math.sqrt(dx * dx + dy * dy) || 1;
    var bend = Math.min(32, Math.max(14, dist * 0.12));
    var cx = (x1 + x2) / 2 - (dy / dist) * bend;
    var cy = (y1 + y2) / 2 + (dx / dist) * bend;
    return {
      d: "M" + x1 + " " + y1 + " Q " + cx + " " + cy + " " + x2 + " " + y2,
      mx: (x1 + 2 * cx + x2) / 4,
      my: (y1 + 2 * cy + y2) / 4
    };
  }

  function graphNode(item, degree) {
    var point = item.graph || { x: 0, y: 0 };
    var r = graphNodeRadius(degree);
    return '<g class="graph-node graph-node--' + esc(item.group || "secondary") + '" data-graph-id="' + esc(item.id) + '" role="button" tabindex="0" aria-label="' + esc(item.name) + ', ' + esc(item.role) + ', связей: ' + (degree || 0) + '">' +
      '<circle class="graph-node-halo" cx="' + point.x + '" cy="' + point.y + '" r="' + (r + 8) + '"></circle>' +
      '<circle class="graph-node-ring" cx="' + point.x + '" cy="' + point.y + '" r="' + r + '"></circle>' +
      '<text class="graph-node-mark" x="' + point.x + '" y="' + (point.y + 4) + '">' + esc(initials(item.name)) + '</text>' +
      '<text class="graph-node-label" x="' + point.x + '" y="' + (point.y + r + 17) + '">' + esc(item.name) + '</text>' +
      '</g>';
  }

  function graphEdge(edge) {
    var a = findCharacter(edge.a);
    var b = findCharacter(edge.b);
    var geometry = graphGeometry(edge);
    if (!a || !b || !geometry) return "";
    var roles = edge.roles || {};
    var roleA = roles[a.id] || "";
    var roleB = roles[b.id] || "";
    var titleParts = [];
    if (roleA) titleParts.push(a.name + ": " + roleA);
    if (roleB) titleParts.push(b.name + ": " + roleB);
    return '<g class="graph-edge" data-edge-a="' + esc(a.id) + '" data-edge-b="' + esc(b.id) + '" data-role-a="' + esc(roleA) + '" data-role-b="' + esc(roleB) + '">' +
      '<title>' + esc(a.name + " / " + b.name + (titleParts.length ? ". " + titleParts.join("; ") : "")) + '</title>' +
      '<path class="graph-edge-line" d="' + geometry.d + '"></path>' +
      '<path class="graph-edge-flow" d="' + geometry.d + '"></path>' +
      '<text class="graph-edge-label" x="' + geometry.mx.toFixed(1) + '" y="' + geometry.my.toFixed(1) + '">' + esc(roleA || roleB) + '</text>' +
      '</g>';
  }

  function graphPanel(item, edges) {
    var groupLabel = { main: "Основной состав", secondary: "Второстепенный", outside: "Вне системы" }[item.group] || "Персонаж";
    var connections = [];
    var seen = {};
    (item.relations || []).forEach(function (relation) {
      var target = findCharacter(relation.id);
      if (!target || target.id === item.id) return;
      if (!edges.some(function (edge) { return (edge.a === item.id && edge.b === target.id) || (edge.b === item.id && edge.a === target.id); })) return;
      seen[target.id] = true;
      connections.push({ target: target, role: relation.role });
    });
    edges.forEach(function (edge) {
      if (edge.a !== item.id && edge.b !== item.id) return;
      var otherId = edge.a === item.id ? edge.b : edge.a;
      if (seen[otherId]) return;
      var other = findCharacter(otherId);
      if (!other) return;
      seen[otherId] = true;
      connections.push({ target: other, role: edge.roles[otherId] || edge.roles[item.id] || "" });
    });
    var relations = connections.map(function (connection) {
      return '<a class="relation-row" href="' + U.dossierUrl(connection.target.id) + '"><span class="rel-name">' + esc(connection.target.name) + '</span><span class="rel-role">' + esc(connection.role) + '</span></a>';
    }).join("");
    return '<p class="eyebrow graph-eyebrow graph-eyebrow--' + esc(item.group || "secondary") + '">' + esc(groupLabel) + '</p>' +
      '<h2>' + esc(item.name) + '</h2>' +
      '<p>' + esc(item.role) + '</p>' +
      '<p class="meta">' + esc(item.status) + ' / ' + esc(item.faction) + ' / связей: ' + connections.length + '</p>' +
      '<div class="relation-list mt-16">' + (relations || '<p class="meta">Связей в архиве нет.</p>') + '</div>' +
      '<div class="mt-24"><a class="link-arrow" href="' + U.dossierUrl(item.id) + '">Открыть досье</a></div>';
  }

  function renderGraph() {
    var items = SITE.characters.slice();
    var edges = graphEdges();
    var degrees = graphDegrees(edges);
    var kira = findCharacter("kira");
    var centerX = kira && kira.graph ? kira.graph.x : 420;
    var centerY = kira && kira.graph ? kira.graph.y : 300;
    var orbits = '<g class="graph-orbits" aria-hidden="true">' +
      [95, 180, 265].map(function (r) {
        return '<circle cx="' + centerX + '" cy="' + centerY + '" r="' + r + '"></circle>';
      }).join("") +
      '<line x1="' + (centerX - 330) + '" y1="' + centerY + '" x2="' + (centerX + 330) + '" y2="' + centerY + '"></line>' +
      '<line x1="' + centerX + '" y1="' + (centerY - 240) + '" x2="' + centerX + '" y2="' + (centerY + 240) + '"></line>' +
      '</g>';
    var lines = edges.map(graphEdge).join("");
    var nodes = items.map(function (item) { return graphNode(item, degrees[item.id] || 0); }).join("");
    var svg = '<svg viewBox="0 0 840 600" role="group" aria-label="Граф связей персонажей Соляного протокола">' +
      '<defs>' +
        '<pattern id="graph-grid" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" fill="none" stroke="rgba(79,232,255,0.075)" stroke-width="1"></path></pattern>' +
        '<radialGradient id="graph-glow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(79,232,255,0.12)"></stop><stop offset="55%" stop-color="rgba(255,61,154,0.05)"></stop><stop offset="100%" stop-color="rgba(2,5,11,0)"></stop></radialGradient>' +
      '</defs>' +
      '<rect width="840" height="600" fill="url(#graph-grid)"></rect>' +
      '<circle cx="' + centerX + '" cy="' + centerY + '" r="290" fill="url(#graph-glow)" aria-hidden="true"></circle>' +
      orbits +
      '<g class="graph-edges">' + lines + '</g>' +
      '<g class="graph-nodes">' + nodes + '</g>' +
      '</svg>';

    main.innerHTML = pageHead("Мир / связи", "Кто кому что должен", "Одиннадцать досье и связи между ними: кураторы, свидетели, долги и подопечные.", [items.length + " персонажей", edges.length + " связей", "цвет по группам"]) +
      '<section class="section--tight"><div class="wrap">' +
        '<div class="graph-toolbar"><div class="graph-filters" role="group" aria-label="Фильтр графа">' +
          '<button type="button" class="graph-filter" data-graph-filter="all" aria-pressed="true">Все</button>' +
          '<button type="button" class="graph-filter" data-graph-filter="main" aria-pressed="false">Основные</button>' +
          '<button type="button" class="graph-filter" data-graph-filter="secondary" aria-pressed="false">Второстепенные</button>' +
          '<button type="button" class="graph-filter" data-graph-filter="outside" aria-pressed="false">Вне системы</button>' +
        '</div><p class="meta">Нажмите на узел: его связи подсветятся, остальные уйдут в тень.</p></div>' +
        '<p class="meta graph-mobile-note">Граф можно листать по горизонтали.</p>' +
        '<div class="graph-layout"><div class="graph-canvas" tabindex="0" aria-label="Граф связей, можно прокручивать по горизонтали">' + svg + '</div><div class="map-panel graph-panel" id="graph-panel" aria-live="polite"></div></div>' +
        '<p class="meta mt-24">Связи взяты из досье. <a class="link-quiet" href="characters.html">Все персонажи</a></p>' +
      '</div></section>' + seamBlock(SITE.seams.graph);

    var panel = document.getElementById("graph-panel");
    var nodeElements = Array.prototype.slice.call(main.querySelectorAll("[data-graph-id]"));
    var edgeElements = Array.prototype.slice.call(main.querySelectorAll(".graph-edge"));
    var filterButtons = Array.prototype.slice.call(main.querySelectorAll("[data-graph-filter]"));
    var currentId = "kira";

    function select(id) {
      var item = findCharacter(id);
      if (!item || !panel) return;
      currentId = id;
      panel.innerHTML = graphPanel(item, edges);
      var neighbors = {};
      edgeElements.forEach(function (edge) {
        var a = edge.getAttribute("data-edge-a");
        var b = edge.getAttribute("data-edge-b");
        var active = a === id || b === id;
        edge.classList.toggle("is-active", active);
        edge.classList.toggle("is-dim", !active);
        if (active) {
          if (a === id) neighbors[b] = true;
          else neighbors[a] = true;
          var label = edge.querySelector(".graph-edge-label");
          if (label) {
            var role = a === id ? edge.getAttribute("data-role-a") : edge.getAttribute("data-role-b");
            if (!role) role = a === id ? edge.getAttribute("data-role-b") : edge.getAttribute("data-role-a");
            label.textContent = role || "";
          }
        }
      });
      nodeElements.forEach(function (node) {
        var nodeId = node.getAttribute("data-graph-id");
        node.setAttribute("aria-pressed", nodeId === id ? "true" : "false");
        node.classList.toggle("is-dim", nodeId !== id && !neighbors[nodeId]);
        node.classList.toggle("is-neighbor", !!neighbors[nodeId]);
      });
    }

    function applyGraphFilter(group) {
      var visible = {};
      filterButtons.forEach(function (button) {
        button.setAttribute("aria-pressed", button.getAttribute("data-graph-filter") === group ? "true" : "false");
      });
      items.forEach(function (item) {
        var show = group === "all" || item.group === group;
        visible[item.id] = show;
        nodeElements.forEach(function (node) {
          if (node.getAttribute("data-graph-id") === item.id) node.classList.toggle("is-hidden", !show);
        });
      });
      edgeElements.forEach(function (edge) {
        var show = visible[edge.getAttribute("data-edge-a")] && visible[edge.getAttribute("data-edge-b")];
        edge.classList.toggle("is-hidden", !show);
      });
      if (!visible[currentId]) {
        var first = items.find(function (item) { return visible[item.id]; });
        if (first) select(first.id);
      }
    }

    nodeElements.forEach(function (node) {
      node.addEventListener("click", function () { select(node.getAttribute("data-graph-id")); });
      node.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          select(node.getAttribute("data-graph-id"));
        }
      });
    });
    filterButtons.forEach(function (button) {
      button.addEventListener("click", function () { applyGraphFilter(button.getAttribute("data-graph-filter")); });
    });
    select("kira");
    var graphCanvas = main.querySelector(".graph-canvas");
    if (graphCanvas && graphCanvas.scrollWidth > graphCanvas.clientWidth) {
      graphCanvas.scrollLeft = (graphCanvas.scrollWidth - graphCanvas.clientWidth) / 2;
    }
  }

  /* Запуск */

  function reveal() {
    var nodes = main.querySelectorAll(".section, .cover, .page-head, .dossier-head, .reader-head");
    if (!("IntersectionObserver" in window)) {
      nodes.forEach(function (node) { node.classList.add("is-in"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    nodes.forEach(function (node) { node.classList.add("reveal"); observer.observe(node); });
  }

  function render() {
    if (!main) return;
    if (page === "home") renderHome();
    else if (page === "library") renderLibrary();
    else if (page === "book") renderBook();
    else if (page === "chapter") renderChapter();
    else if (page === "world") renderWorld();
    else if (page === "glossary") renderGlossaryPage();
    else if (page === "timeline") renderTimelinePage();
    else if (page === "publishers") renderPublishers();
    else if (page === "map") renderMap();
    else if (page === "graph") renderGraph();
    else if (page === "characters") renderCharacters();
    else if (page === "locations") renderLocations();
    else if (page === "corporations") renderCorporations();
    else if (page === "implants") renderCatalogue("implant");
    else if (page === "weapons") renderCatalogue("weapon");
    else if (page === "gallery") renderGallery();
    else if (page === "about") renderAbout();
    else if (page === "credits") renderCredits();
    else if (page === "support") renderSupport();
    else if (page === "sounds") renderSounds();
    else if (page === "pitch") renderPitch();
    else if (page === "dossier") renderDossier();
    else notFound();
    reveal();
  }

  render();
})();
