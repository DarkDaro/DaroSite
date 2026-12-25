/* Шапка, подвал, поиск, слой 2. Классический скрипт, без модулей. */

(function () {
  "use strict";

  var SITE = window.SITE;
  var doc = document;

  function uiSound(name, options) {
    if (window.SolSound && window.SolSound.effect) window.SolSound.effect(name, options);
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function img(slug, options) {
    options = options || {};
    var meta = SITE.images[slug];
    if (!meta) return "";
    var widths = meta.widths;
    var fallback = widths[Math.min(1, widths.length - 1)];
    var srcset = widths.map(function (w) {
      return "assets/art/" + slug + "-" + w + ".webp " + w + "w";
    }).join(", ");
    var height = Math.round(fallback / meta.ratio);
    var sizes = options.sizes || "(max-width: 680px) 100vw, (max-width: 1100px) 50vw, 33vw";
    return '<img src="assets/art/' + slug + "-" + fallback + '.webp" srcset="' + srcset + '" sizes="' + esc(sizes) + '" width="' + fallback + '" height="' + height + '" alt="' + esc(options.alt || "") + '" loading="' + (options.loading || "lazy") + '" decoding="async" style="--focus:' + esc(options.focus || "50% 50%") + '">';
  }

  function plate(slug, options) {
    options = options || {};
    return '<span class="plate ' + (options.cls || "plate--wide") + '">' + img(slug, options) +
      (options.num ? '<span class="plate-num">' + esc(options.num) + "</span>" : "") + "</span>";
  }

  var coverData = {
    sol: { kicker: "роман", title: ["Соляной", "протокол"], author: "Илья Верес", code: "К. / 2026", mark: "С" },
    wet: { kicker: "сборник", title: ["Мокрый", "след"], author: "Илья Верес", code: "записи / 2026", mark: "М" },
    zero: { kicker: "повесть", title: ["Станция", "«Ноль»"], author: "Илья Верес", code: "в работе / 2027", mark: "0" },
    salt: { kicker: "артбук", title: ["Соль"], author: "Илья Верес", code: "справочник / 2026", mark: "Na" }
  };

  function coverHTML(key, options) {
    options = options || {};
    var data = coverData[key] || coverData.sol;
    var lines = data.title.map(function (line) { return "<span>" + esc(line) + "</span>"; }).join("");
    return '<span class="book-cover bc--' + esc(key) + (options.large ? " bc--large" : "") + '" aria-label="Обложка: ' + esc(data.title.join(" ")) + '">' +
      '<span class="bc-kicker">' + esc(data.kicker) + "</span>" +
      '<span class="bc-title">' + lines + "</span>" +
      '<span class="bc-rule"></span>' +
      '<span class="bc-author">' + esc(data.author) + "</span>" +
      '<span class="bc-code">' + esc(data.code) + "</span>" +
      '<span class="bc-mark">' + esc(data.mark) + "</span>" +
      "</span>";
  }

  var nav = [
    { label: "Библиотека", href: "library.html", pages: ["library"] },
    { label: "Главы", href: "book.html", pages: ["book", "chapter"] },
    { label: "Мир", href: "world.html", pages: ["world", "characters", "locations", "corporations", "implants", "weapons", "dossier", "graph", "glossary", "timeline"] },
    { label: "Карта", href: "map.html", pages: ["map"] },
    { label: "Галерея", href: "gallery.html", pages: ["gallery"] },
    { label: "Автор", href: "about.html", pages: ["about"] },
    { label: "Поддержать", href: "support.html", pages: ["support"] }
  ];

  function pageName() {
    if (doc.body && doc.body.dataset.page) return doc.body.dataset.page;
    return "home";
  }

  function headerHTML() {
    var current = pageName();
    var links = nav.map(function (item) {
      var active = item.pages.indexOf(current) !== -1;
      return '<a href="' + item.href + '"' + (active ? ' aria-current="page"' : "") + ">" + esc(item.label) + "</a>";
    }).join("");
    return '<header class="site-header">' +
      '<div class="wrap header-inner">' +
        '<a class="brand" href="index.html" aria-label="Соляной протокол, на главную">' +
          '<span class="brand-mark">Соляной протокол</span>' +
          '<span class="brand-sub">архив / роман</span>' +
        "</a>" +
        '<nav class="main-nav" aria-label="Основная навигация">' + links + "</nav>" +
        '<div class="header-tools">' +
          '<button class="search-open" type="button" data-open-search aria-label="Открыть поиск">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5 21 21"></path></svg>' +
            '<span>Поиск</span><kbd>Ctrl K</kbd>' +
          "</button>" +
          '<button class="sound-toggle" type="button" data-sound-toggle aria-pressed="false" aria-label="Звук вкл или выкл" title="Включить музыку и эффекты">' +
            '<svg class="sound-icon sound-icon--on" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z"></path><path d="M16 8.5a5 5 0 0 1 0 7"></path><path d="M18.5 6a8.5 8.5 0 0 1 0 12"></path></svg>' +
            '<svg class="sound-icon sound-icon--off" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z"></path><path d="m16 9 5 5"></path><path d="m21 9-5 5"></path></svg>' +
            '<span class="sound-label">Звук</span>' +
          "</button>" +
          '<button class="search-open mixer-open" type="button" data-open-mixer aria-label="Открыть микшер звука и темы">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h8M17 6h3M4 12h2M10 12h10M4 18h10M18 18h2"></path><circle cx="14.5" cy="6" r="2"></circle><circle cx="8" cy="12" r="2"></circle><circle cx="16" cy="18" r="2"></circle></svg>' +
            '<span>Микшер</span>' +
          "</button>" +
          '<button class="layer-toggle" type="button" data-layer-toggle aria-pressed="false" title="Показать служебные пометки">' +
            '<span class="dot" aria-hidden="true"></span><span class="layer-label">Слой 2</span>' +
          "</button>" +
          '<button class="menu-toggle" type="button" data-open-menu aria-label="Открыть меню" aria-expanded="false"><span></span></button>' +
        "</div>" +
      "</div>" +
    "</header>";
  }

  function footerHTML() {
    return '<footer class="site-footer">' +
      '<div class="wrap">' +
        '<div class="footer-grid">' +
          '<div><h2>Архив</h2><a href="library.html">Библиотека</a><a href="book.html">Соляной протокол</a><a href="gallery.html">Галерея пластин</a><a href="about.html">Об авторе</a><a href="support.html">Поддержать автора</a></div>' +
          '<div><h2>Мир</h2><a href="characters.html">Персонажи</a><a href="graph.html">Граф связей</a><a href="locations.html">Локации</a><a href="map.html">Карта</a><a href="corporations.html">Организации</a><a href="implants.html">Имплантаты</a><a href="weapons.html">Вооружение</a></div>' +
          '<div><h2>Служебное</h2><a href="world.html">Разрез Кассия</a><a href="glossary.html">Словарь</a><a href="timeline.html">Хронология</a><a href="book.html#contents">Содержание</a><a href="sounds.html">Аудио-стенд</a><a href="about.html#project">О проекте</a><a href="about.html#sound">Настройки звука</a></div>' +
          '<div><h2>О сайте</h2><p class="footer-note">Артбук-архив романа. Книга, автор, город и персонажи вымышлены.</p></div>' +
        "</div>" +
        '<div class="footer-bottom">' +
          '<p class="meta">© 2026 Илья Верес. Демонстрационные материалы.</p>' +
          '<p class="meta">Кассий / открыто 5 из 34 глав / слой 2</p>' +
        "</div>" +
      "</div>" +
    "</footer>";
  }

  function dialogHTML() {
    return '<dialog class="search-dialog" id="search-dialog" aria-label="Поиск по архиву">' +
      '<div class="dialog-head"><span class="dialog-title">Поиск по архиву</span><button class="dialog-close" type="button" data-close-search aria-label="Закрыть поиск">×</button></div>' +
      '<div class="dialog-body">' +
        '<div class="search-field">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5 21 21"></path></svg>' +
          '<input type="search" id="search-input" placeholder="Глава, имя, место, термин" autocomplete="off" spellcheck="false" aria-label="Поисковый запрос" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="search-results" aria-activedescendant="">' +
        "</div>" +
        '<div class="search-filters" role="group" aria-label="Фильтр поиска">' +
          '<button type="button" class="search-filter" data-search-filter="all" aria-pressed="true">Все</button>' +
          '<button type="button" class="search-filter" data-search-filter="Главы" aria-pressed="false">Главы</button>' +
          '<button type="button" class="search-filter" data-search-filter="Персонажи" aria-pressed="false">Персонажи</button>' +
          '<button type="button" class="search-filter" data-search-filter="Локации" aria-pressed="false">Локации</button>' +
          '<button type="button" class="search-filter" data-search-filter="Словарь" aria-pressed="false">Словарь</button>' +
          '<button type="button" class="search-filter" data-search-filter="Галерея" aria-pressed="false">Галерея</button>' +
        "</div>" +
        '<p class="meta search-hint" id="search-hint" aria-live="polite">Начните вводить. Стрелки и Enter работают.</p>' +
        '<div class="search-results" id="search-results" role="listbox" aria-label="Результаты поиска" tabindex="-1"></div>' +
      "</div>" +
    "</dialog>" +
    '<dialog class="menu-dialog" id="menu-dialog" aria-label="Меню">' +
      '<div class="dialog-head"><span class="dialog-title">Навигация</span><button class="dialog-close" type="button" data-close-menu aria-label="Закрыть меню">×</button></div>' +
      '<div class="dialog-body">' +
        '<nav class="menu-nav" aria-label="Мобильная навигация">' +
          nav.map(function (item) { return '<a href="' + item.href + '">' + esc(item.label) + "<span>перейти</span></a>"; }).join("") +
        "</nav>" +
        '<p class="meta menu-note">Второй контур: служебные пометки поверх основного текста. Страница меняет фон и подсветку, проявляются швы. Включается кнопкой «Слой 2» в шапке.</p>' +
      "</div>" +
    "</dialog>" +
    '<dialog class="mixer-dialog" id="mixer-dialog" aria-label="Микшер звука и темы">' +
      '<div class="dialog-head"><span class="dialog-title">Микшер архива</span><button class="dialog-close" type="button" data-close-mixer aria-label="Закрыть микшер">×</button></div>' +
      '<div class="dialog-body mixer-body">' +
        '<p class="meta">Громкости и темы архива. Настройки запоминаются в браузере и действуют на всех страницах.</p>' +
        '<div class="volume-row"><label for="mix-master">Общая</label><input id="mix-master" class="volume-slider" type="range" min="0" max="100" step="1" value="70" data-volume aria-label="Общая громкость"><output class="volume-value" for="mix-master" data-volume-value>70%</output></div>' +
        '<div class="volume-row"><label for="mix-music">Фоновая музыка</label><input id="mix-music" class="volume-slider" type="range" min="0" max="150" step="5" value="100" data-music-gain aria-label="Громкость фоновой музыки"><output class="volume-value" for="mix-music" data-music-gain-value>100%</output></div>' +
        '<div class="volume-row"><label for="mix-fx">Эффекты</label><input id="mix-fx" class="volume-slider" type="range" min="0" max="150" step="5" value="100" data-fx-gain aria-label="Громкость эффектов"><output class="volume-value" for="mix-fx" data-fx-gain-value>100%</output></div>' +
        '<div class="volume-row"><label for="mix-amb">Дождь и город</label><input id="mix-amb" class="volume-slider" type="range" min="0" max="150" step="5" value="100" data-amb-gain aria-label="Громкость второго слоя"><output class="volume-value" for="mix-amb" data-amb-gain-value>100%</output></div>' +
        '<p class="meta">«Дождь и город» — второй слой поверх базы: гул под машинами, дрон, сирена. Вкл-выкл слоя — на странице «Аудио-стенд».</p>' +
        '<div class="mixer-voice">' +
          '<div class="volume-row"><label for="mix-voice-mode">Озвучка</label><select id="mix-voice-mode" class="mixer-select" data-voice-mode><option value="solo">Только голос</option><option value="together">Вместе с темой</option></select></div>' +
          '<div class="volume-row"><label for="mix-voice-pick">Голос</label><select id="mix-voice-pick" class="mixer-select" data-voice-pick><option value="">Авто</option></select></div>' +
          '<div class="volume-row"><label for="mix-voice-rate">Темп речи</label><input id="mix-voice-rate" class="volume-slider" type="range" min="70" max="130" step="5" value="95" data-voice-rate aria-label="Темп речи"><output class="volume-value" for="mix-voice-rate" data-voice-rate-value>95%</output></div>' +
        "</div>" +
        '<div class="volume-row"><button class="layer-toggle" type="button" data-preset-night aria-label="Включить ночной режим">Ночной режим</button><span class="meta">тише, эффекты минимум</span></div>' +
        '<div class="mixer-themes">' +
          '<div class="mixer-theme"><label for="mix-page-theme">Тема страницы</label><select id="mix-page-theme" data-page-theme><option value="archive">Архив</option><option value="polotno">Полотно</option><option value="sol">Соль</option></select></div>' +
          '<div class="mixer-theme"><label for="mix-ui-theme">Тема интерфейса</label><select id="mix-ui-theme" data-ui-theme><option value="gold">Золото</option><option value="steel">Сталь</option><option value="copper">Медь</option><option value="night">Ночь</option></select></div>' +
        "</div>" +
      "</div>" +
    "</dialog>";
  }

  function scrollTopHTML() {
    return '<button class="scroll-top-btn" id="scroll-top-btn" type="button" aria-label="Вернуться наверх" aria-hidden="true" tabindex="-1">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 15 7-7 7 7"></path></svg>' +
    "</button>";
  }

  function buildHeader() {
    var host = doc.getElementById("site-header");
    if (host) host.innerHTML = headerHTML();
    var footer = doc.getElementById("site-footer");
    if (footer) footer.innerHTML = footerHTML();
    var holder = doc.createElement("div");
    holder.innerHTML = dialogHTML();
    while (holder.firstChild) doc.body.appendChild(holder.firstChild);
    if (!doc.getElementById("scroll-top-btn")) {
      var topHolder = doc.createElement("div");
      topHolder.innerHTML = scrollTopHTML();
      doc.body.appendChild(topHolder.firstChild);
    }
    if (!doc.querySelector(".layer-badge")) {
      var badgeHolder = doc.createElement("div");
      badgeHolder.innerHTML = '<div class="layer-badge" aria-hidden="true"><span class="layer-badge-dot"></span>Второй контур</div>';
      doc.body.appendChild(badgeHolder.firstChild);
    }
  }

  function buildIndex() {
    var items = [];
    SITE.works.forEach(function (work) {
      items.push({ title: work.title, type: "Книга", group: "Библиотека", url: work.id === "sol" ? "book.html" : "library.html", text: [work.tagline, work.annotation, work.type, work.year, work.status].join(" ") });
    });
    items.push({ title: "Об авторе", type: "Книга", group: "Библиотека", url: "about.html", text: [SITE.meta.logline, SITE.meta.annotation].join(" ") });
    items.push({ title: "Поддержать автора", type: "Страница", group: "Библиотека", url: "support.html", text: ["Поддержать архив", "Boosty", "Telegram", "DonationAlerts", SITE.support && SITE.support.lead ? SITE.support.lead : ""].join(" ") });
    SITE.world.blocks.forEach(function (block) {
      items.push({ title: block.title, type: "Мир", group: "Мир", url: "world.html", text: block.text });
    });
    SITE.chapters.forEach(function (chapter) {
      items.push({ title: chapter.n + ". " + chapter.title, type: "Глава", group: "Главы", url: "chapter.html?n=" + chapter.n, text: chapter.synopsis || "" });
    });
    SITE.characters.forEach(function (item) {
      items.push({ title: item.name, type: "Досье", group: "Персонажи", url: "dossier.html?id=" + encodeURIComponent(item.id), text: [item.role, item.aliases, item.faction, item.quote, (item.tags || []).join(" "), (item.bio || []).join(" ")].join(" ") });
    });
    SITE.locations.forEach(function (item) {
      items.push({ title: item.name, type: "Локация", group: "Локации", url: "dossier.html?id=" + encodeURIComponent(item.id), text: [item.tier, item.summary, item.control, item.access, (item.bio || []).join(" ")].join(" ") });
    });
    SITE.corporations.forEach(function (item) {
      items.push({ title: item.name, type: "Организация", group: "Организации", url: "dossier.html?id=" + encodeURIComponent(item.id), text: [item.sector, item.summary, item.motto, (item.bio || []).join(" ")].join(" ") });
    });
    SITE.implants.forEach(function (item) {
      items.push({ title: item.name, type: "Имплантат", group: "Имплантаты", url: "dossier.html?id=" + encodeURIComponent(item.id), text: [item.cls, item.maker, item.summary, item.bio].join(" ") });
    });
    SITE.weapons.forEach(function (item) {
      items.push({ title: item.name, type: "Вооружение", group: "Вооружение", url: "dossier.html?id=" + encodeURIComponent(item.id), text: [item.cls, item.maker, item.summary, item.bio].join(" ") });
    });
    SITE.glossary.forEach(function (item) {
      items.push({ title: item.term, type: "Термин", group: "Словарь", url: "glossary.html#term-" + (SITE.glossary.indexOf(item) + 1), text: item.text });
    });
    SITE.gallery.forEach(function (item) {
      items.push({ title: item.title, type: "Пластина", group: "Галерея", url: "gallery.html#" + item.id, text: [item.type, item.note].join(" ") });
    });
    return items;
  }

  function initSearch() {
    var dialog = doc.getElementById("search-dialog");
    var input = doc.getElementById("search-input");
    var results = doc.getElementById("search-results");
    var hint = doc.getElementById("search-hint");
    if (!dialog || !input || !results) return;
    var FuseCtor = typeof Fuse === "function" ? Fuse : (window.Fuse && window.Fuse.default);
    if (!FuseCtor) return;
    var index = buildIndex();
    var fuse = new FuseCtor(index, {
      keys: [{ name: "title", weight: 0.6 }, { name: "text", weight: 0.3 }, { name: "type", weight: 0.1 }],
      threshold: 0.36,
      ignoreLocation: true,
      minMatchCharLength: 2,
      includeScore: true
    });
    var selected = 0;
    var current = [];
    var activeFilter = "all";
    var soundQuiet = false; /* звук подсказки: только на смене пусто/нашлось */

    function escapeRegExp(value) {
      return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    function queryTerms(query) {
      return String(query).trim().split(/\s+/).filter(function (term) { return term.length >= 2; });
    }

    function highlight(text, query) {
      var safe = esc(text);
      var terms = queryTerms(query);
      if (!terms.length) return safe;
      var pattern = terms.map(function (term) { return escapeRegExp(esc(term)); }).join("|");
      try {
        return safe.replace(new RegExp("(" + pattern + ")", "gi"), "<mark>$1</mark>");
      } catch (error) {
        return safe;
      }
    }

    function snippet(text, query) {
      var value = String(text || "").replace(/\s+/g, " ").trim();
      if (!value) return "";
      var terms = queryTerms(query);
      var at = -1;
      terms.forEach(function (term) {
        var found = value.toLowerCase().indexOf(term.toLowerCase());
        if (found >= 0 && (at < 0 || found < at)) at = found;
      });
      if (at < 0) at = 0;
      var start = Math.max(0, at - 54);
      var end = Math.min(value.length, at + 128);
      var cut = value.slice(start, end);
      if (start > 0) cut = "…" + cut;
      if (end < value.length) cut += "…";
      return cut;
    }

    function setFilter(value) {
      activeFilter = value || "all";
      doc.querySelectorAll("[data-search-filter]").forEach(function (button) {
        button.setAttribute("aria-pressed", button.getAttribute("data-search-filter") === activeFilter ? "true" : "false");
      });
    }

    function open() {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open");
      input.value = "";
      results.innerHTML = "";
      setFilter("all");
      hint.textContent = "Начните вводить. Стрелки и Enter работают.";
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      window.setTimeout(function () { input.focus(); }, 30);
      uiSound("open");
    }

    function close() {
      if (dialog.open) dialog.close();
      else dialog.removeAttribute("open");
      uiSound("close");
    }

    function render(list) {
      selected = 0;
      var query = input.value.trim();
      var filtered = activeFilter === "all" ? list : list.filter(function (item) { return item.group === activeFilter; });
      filtered = filtered.slice(0, 40);
      current = filtered;
      if (!query) {
        results.innerHTML = "";
        hint.textContent = "Начните вводить. Стрелки и Enter работают.";
        input.setAttribute("aria-expanded", "false");
        input.removeAttribute("aria-activedescendant");
        soundQuiet = false;
        return;
      }
      if (!filtered.length) {
        results.innerHTML = '<p class="search-empty">Ничего не найдено. Попробуйте «Кира», «соль» или «дамба».</p>';
        hint.textContent = "0 результатов";
        input.setAttribute("aria-expanded", "false");
        input.removeAttribute("aria-activedescendant");
        if (!soundQuiet) { uiSound("error"); soundQuiet = true; }
        return;
      }
      var groups = {};
      filtered.forEach(function (item) {
        if (!groups[item.group]) groups[item.group] = [];
        groups[item.group].push(item);
      });
      var html = "";
      Object.keys(groups).forEach(function (group) {
        html += '<div class="search-group" role="presentation"><h3 role="presentation">' + esc(group) + "</h3>";
        groups[group].forEach(function (item) {
          var pos = current.indexOf(item);
          html += '<a class="search-result" role="option" id="search-opt-' + pos + '" href="' + esc(item.url) + '" data-pos="' + pos + '">' +
            '<span class="r-title">' + highlight(item.title, query) + '</span>' +
            '<span class="r-type">' + esc(item.type) + '</span>' +
            '<span class="r-snippet">' + highlight(snippet(item.text, query), query) + '</span>' +
            '</a>';
        });
        html += "</div>";
      });
      results.innerHTML = html;
      hint.textContent = filtered.length + " " + plural(filtered.length, ["результат", "результата", "результатов"]);
      input.setAttribute("aria-expanded", "true");
      if (soundQuiet) { uiSound("found"); soundQuiet = false; }
      mark();
    }

    function mark() {
      var nodes = results.querySelectorAll(".search-result");
      nodes.forEach(function (node, i) {
        if (i === selected) {
          node.setAttribute("aria-selected", "true");
          input.setAttribute("aria-activedescendant", node.id || "");
          if (node.scrollIntoView) node.scrollIntoView({ block: "nearest" });
        } else {
          node.removeAttribute("aria-selected");
        }
      });
      if (!nodes.length) input.removeAttribute("aria-activedescendant");
    }

    function onInput() {
      var query = input.value.trim();
      if (query.length < 2) {
        render([]);
        hint.textContent = "Введите хотя бы два символа.";
        return;
      }
      uiSound("key", { gainScale: 0.4 });
      var found = fuse.search(query).map(function (entry) { return entry.item; });
      render(found);
    }

    function onKey(event) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        selected = Math.min(selected + 1, current.length - 1);
        mark();
        uiSound("key", { gainScale: 0.3 });
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        selected = Math.max(selected - 1, 0);
        mark();
        uiSound("key", { gainScale: 0.3 });
      } else if (event.key === "Enter") {
        if (current[selected]) {
          event.preventDefault();
          window.location.href = current[selected].url;
        }
      }
    }

    input.addEventListener("input", onInput);
    input.addEventListener("keydown", onKey);
    results.addEventListener("click", function (event) {
      var link = event.target.closest(".search-result");
      if (link) close();
    });
    doc.querySelectorAll("[data-search-filter]").forEach(function (button) {
      button.addEventListener("click", function () {
        setFilter(button.getAttribute("data-search-filter"));
        onInput();
        input.focus();
      });
    });
    doc.querySelectorAll("[data-open-search]").forEach(function (button) {
      button.addEventListener("click", open);
    });
    var closer = doc.querySelector("[data-close-search]");
    if (closer) closer.addEventListener("click", close);
    dialog.addEventListener("cancel", close);
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) close();
    });
    doc.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        open();
      } else if (event.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(doc.activeElement.tagName)) {
        event.preventDefault();
        open();
      }
    });
  }

  function initMenu() {
    var dialog = doc.getElementById("menu-dialog");
    var opener = doc.querySelector("[data-open-menu]");
    if (!dialog || !opener) return;
    function open() {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      opener.setAttribute("aria-expanded", "true");
      uiSound("open");
    }
    function close() {
      if (dialog.open) dialog.close();
      else dialog.removeAttribute("open");
      opener.setAttribute("aria-expanded", "false");
      uiSound("close");
    }
    opener.addEventListener("click", open);
    var closer = doc.querySelector("[data-close-menu]");
    if (closer) closer.addEventListener("click", close);
    dialog.querySelectorAll("a").forEach(function (link) { link.addEventListener("click", close); });
    dialog.addEventListener("cancel", close);
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) close();
    });
  }

  /* Темы страницы и интерфейса: применяются к <html>, хранятся в localStorage. */

  function readTheme(key, fallback) {
    try {
      var stored = window.localStorage.getItem(key);
      if (stored) return stored;
    } catch (error) { /* без хранилища */ }
    return fallback;
  }

  function writeTheme(key, value) {
    try { window.localStorage.setItem(key, value); } catch (error) { /* без хранилища */ }
  }

  function applyThemes() {
    doc.documentElement.dataset.pageTheme = readTheme("sol-page-theme", "archive");
    doc.documentElement.dataset.uiTheme = readTheme("sol-ui-theme", "gold");
  }

  function initMixer() {
    applyThemes();
    var dialog = doc.getElementById("mixer-dialog");
    var opener = doc.querySelector("[data-open-mixer]");
    if (!dialog || !opener) return;

    function sync() {
      var ss = window.SolSound;
      if (!ss || !ss.getState) return;
      var state = ss.getState();
      [["masterVolume", "[data-volume]"], ["musicGain", "[data-music-gain]"], ["fxGain", "[data-fx-gain]"], ["ambGain", "[data-amb-gain]"]].forEach(function (pair) {
        var input = dialog.querySelector(pair[1]);
        if (!input) return;
        var percent = Math.round((state[pair[0]] || 0) * 100);
        input.style.setProperty("--volume", percent + "%");
        if (input.value !== String(percent)) input.value = String(percent);
        var output = input.parentElement.querySelector("output");
        if (output) output.textContent = percent + "%";
      });
      var pageSelect = dialog.querySelector("[data-page-theme]");
      var uiSelect = dialog.querySelector("[data-ui-theme]");
      if (pageSelect && pageSelect.value !== doc.documentElement.dataset.pageTheme) pageSelect.value = doc.documentElement.dataset.pageTheme;
      if (uiSelect && uiSelect.value !== doc.documentElement.dataset.uiTheme) uiSelect.value = doc.documentElement.dataset.uiTheme;
    }

    function open() {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      sync();
      if (window.SolSound && window.SolSound.syncMixer) window.SolSound.syncMixer();
      uiSound("open");
    }
    function close() {
      if (dialog.open) dialog.close();
      else dialog.removeAttribute("open");
      uiSound("close");
    }

    opener.addEventListener("click", open);
    var nightPreset = dialog.querySelector("[data-preset-night]");
    if (nightPreset) nightPreset.addEventListener("click", function () {
      var ss = window.SolSound;
      if (!ss) return;
      if (ss.setEnabled) ss.setEnabled(true);
      ss.setVolume(0.4);
      ss.setMusicGain(0.6);
      ss.setFxGain(0.3);
      ss.setAmbGain(0.3);
      if (ss.syncMixer) ss.syncMixer();
      if (ss.syncVolume) ss.syncVolume();
      uiSound("toggle");
    });
    var closer = doc.querySelector("[data-close-mixer]");
    if (closer) closer.addEventListener("click", close);
    dialog.addEventListener("cancel", close);
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) close();
    });
    dialog.addEventListener("change", function (event) {
      /* matches, а не closest: <html data-page-theme> — предок диалога,
         closest находил его от селекта интерфейса, и тема интерфейса
         молча перезаписывала тему страницы (баг ночного режима). */
      var target = event.target;
      if (!target.matches) return;
      if (target.matches("[data-page-theme]")) {
        doc.documentElement.dataset.pageTheme = target.value;
        writeTheme("sol-page-theme", target.value);
        uiSound("toggle");
      } else if (target.matches("[data-ui-theme]")) {
        doc.documentElement.dataset.uiTheme = target.value;
        writeTheme("sol-ui-theme", target.value);
        uiSound("toggle");
      }
    });
  }

  function initScrollToTop() {
    var button = doc.getElementById("scroll-top-btn");
    if (!button) return;
    var ticking = false;

    function update() {
      ticking = false;
      var visible = (window.scrollY || window.pageYOffset || 0) > 400;
      button.classList.toggle("visible", visible);
      button.setAttribute("aria-hidden", visible ? "false" : "true");
      button.tabIndex = visible ? 0 : -1;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    button.addEventListener("click", function () {
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  function readLayer() {
    try {
      var stored = window.localStorage.getItem("sol-layer");
      if (stored === "1" || stored === "2") return stored;
    } catch (error) { /* локальное хранилище может быть недоступно */ }
    return "1";
  }

  /* Пометки, которые раскрывает второй контур: швы, инлайн-швы,
     служебные подписи галереи и ритмы читалки. */
  function marksCount() {
    return doc.querySelectorAll(".seam, .seam-inline, .g-service, .reader-beats").length;
  }

  function updateBadge() {
    var badge = doc.querySelector(".layer-badge");
    if (!badge) return;
    var on = doc.documentElement.dataset.layer === "2";
    badge.innerHTML = '<span class="layer-badge-dot"></span>' +
      (on ? "Второй контур · пометок: " + marksCount() : "Второй контур");
  }

  function curtainEl() {
    var el = doc.querySelector(".layer-curtain");
    if (!el) {
      el = doc.createElement("div");
      el.className = "layer-curtain";
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = '<div class="layer-curtain-scan"></div><div class="layer-curtain-log"></div>';
      doc.body.appendChild(el);
    }
    return el;
  }

  /* Церемония переключения: терминальный лог диагностики с реальными
     цифрами страницы + сканирующая полоса. При reduced-motion — нет. */
  function playCurtain(on) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var seams = doc.querySelectorAll(".seam, .seam-inline").length;
    var services = doc.querySelectorAll(".g-service").length;
    var beats = doc.querySelectorAll(".reader-beats").length;
    var lines = on ? [
      "КОНТУР 2 // РАСШИРЕНИЕ ДОСТУПА",
      "швов: " + seams,
      "служебных подписей: " + services,
      "ритмов читалки: " + beats,
      "статус: раскрыто"
    ] : [
      "КОНТУР 2 // ЗАКРЫТИЕ",
      "служебный доступ отозван",
      "статус: архив / роман"
    ];
    var part = doc.body.dataset.part;
    if (on && part) lines.splice(1, 0, "часть " + part + " — слой плотнеет");
    if (on && seams + services + beats === 0) {
      lines.splice(2, 3, "на этой странице пометок нет — они на других маршрутах");
    }
    var el = curtainEl();
    var log = el.querySelector(".layer-curtain-log");
    el.classList.add("is-live");
    el.classList.toggle("is-close", !on);
    log.innerHTML = "";
    lines.forEach(function (line, i) {
      var row = doc.createElement("div");
      row.className = "layer-curtain-row";
      row.textContent = line;
      row.style.animationDelay = i * 110 + "ms";
      log.appendChild(row);
    });
    window.clearTimeout(el._timer);
    el._timer = window.setTimeout(function () {
      el.classList.remove("is-live", "is-close");
      log.innerHTML = "";
    }, on ? 1500 : 850);
  }

  function setLayer(value, silent) {
    var layer = value === "2" ? "2" : "1";
    var was = doc.documentElement.dataset.layer;
    doc.documentElement.dataset.layer = layer;
    var brandSub = doc.querySelector(".brand-sub");
    if (brandSub) brandSub.textContent = layer === "2" ? "второй контур" : "архив / роман";
    doc.querySelectorAll("[data-layer-toggle]").forEach(function (button) {
      button.setAttribute("aria-pressed", layer === "2" ? "true" : "false");
      var label = button.querySelector(".layer-label");
      if (label) label.textContent = layer === "2" ? "Слой 2 вкл." : "Слой 2";
      button.title = layer === "2" ? "Скрыть служебные пометки" : "Показать служебные пометки";
      button.setAttribute("aria-label", layer === "2" ? "Скрыть служебные пометки слоя 2" : "Показать служебные пометки слоя 2");
    });
    try { window.localStorage.setItem("sol-layer", layer); } catch (error) { /* без хранилища */ }
    updateBadge();
    if (!silent && was && was !== layer) playCurtain(layer === "2");
  }

  function initLayer() {
    setLayer(readLayer(), true);
    doc.querySelectorAll("[data-layer-toggle]").forEach(function (button) {
      button.addEventListener("click", function () {
        setLayer(doc.documentElement.dataset.layer === "2" ? "1" : "2");
      });
    });
  }

  function plural(number, forms) {
    var n = Math.abs(number) % 100;
    var n1 = n % 10;
    if (n > 10 && n < 20) return forms[2];
    if (n1 > 1 && n1 < 5) return forms[1];
    if (n1 === 1) return forms[0];
    return forms[2];
  }

  window.Util = {
    esc: esc,
    img: img,
    plate: plate,
    cover: coverHTML,
    plural: plural,
    chapterUrl: function (n) { return "chapter.html?n=" + n; },
    dossierUrl: function (id) { return "dossier.html?id=" + encodeURIComponent(id); },
    param: function (name, fallback) {
      try {
        var params = new URLSearchParams(window.location.search);
        return params.get(name) || fallback;
      } catch (error) {
        return fallback;
      }
    }
  };

  buildHeader();
  initSearch();
  initMenu();
  initMixer();
  initScrollToTop();
  initLayer();
})();
