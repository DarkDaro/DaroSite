/* Музыка, звуковые эффекты и озвучка. Классический скрипт, без модулей и без fetch. */

(function () {
  "use strict";

  var doc = document;
  var STORAGE_KEY = "sol-sound";
  var VOLUME_KEY = "sol-volume";
  var AMB_KEY = "sol-amb";
  var FON_KEY = "sol-fon";
  var AMB_GAIN_KEY = "sol-amb-gain";
  var MUSIC_GAIN_KEY = "sol-music-gain";
  var FX_GAIN_KEY = "sol-fx-gain";
  var TRACK_KEY = "sol-sound-track";
  var TIME_KEY = "sol-sound-time";
  var VOICE_MODE_KEY = "sol-voice-mode";
  var VOICE_NAME_KEY = "sol-voice-name";
  var VOICE_RATE_KEY = "sol-voice-rate";
  var VOICE_DUCK = 0.3;
  var VOICE_RATE_DEFAULT = 0.95;
  var MUSIC_BASE = 0.18;
  var LAYER_BASE = 0.1;
  var EFFECT_BASE = 0.09;
  var VOICE_BASE = 0.6;
  var DEFAULT_VOLUME = 0.7;
  var tracks = {
    rain: "assets/audio/rain.mp3",
    paper: "assets/audio/paper.mp3",
    industry: "assets/audio/industry.mp3",
    neon: "assets/audio/neon.mp3",
    signal: "assets/audio/signal.mp3",
    "rain-heavy": "assets/audio/packs/rain-heavy.mp3",
    "city-night": "assets/audio/packs/city-night.mp3",
    drone: "assets/audio/packs/drone.mp3",
    machines: "assets/audio/packs/machines.mp3",
    "hum-low": "assets/audio/packs/hum-low.mp3",
    sea: "assets/audio/packs/sea.mp3",
    "siren-far": "assets/audio/packs/siren-far.mp3",
    weave: "assets/audio/packs/weave.mp3",
    station: "assets/audio/packs/station.mp3"
  };

  /* Названия треков для системного плеера (наушники, шторка уведомлений). */
  var TRACK_TITLES = {
    rain: "Дождь — карта города",
    paper: "Бумага — библиотека и книга",
    industry: "Индустрия — издателям",
    neon: "Неон — галерея",
    signal: "Сигнал — автор",
    "rain-heavy": "Сильный дождь — главная и часть 1",
    "city-night": "Ночной город — мир",
    drone: "Дрон — часть 3",
    machines: "Машины — часть 2",
    "hum-low": "Низкий гул — часть 2",
    sea: "Море — поддержка",
    "siren-far": "Дальняя сирена — досье",
    weave: "Полотно — граф связей",
    station: "Станция без расписания — 404"
  };

  var SAMPLE_BASE = "assets/audio/packs/";
  var SAMPLES = {
    click: "ui-click.mp3",
    open: "ui-popup.mp3",
    close: "ui-back.mp3",
    page: "keys.mp3",
    tick: "ui-click.mp3",
    toggle: "ui-select.mp3",
    found: "confirm.mp3",
    error: "reject.mp3",
    boot: "ui-boot.mp3",
    select: "ui-select.mp3",
    remove: "ui-remove.mp3",
    chime: "ui-chime.mp3",
    hint: "ui-hint.mp3",
    glitch: "glitch.mp3",
    buzz: "glitch-buzz.mp3",
    roar: "glitch-roar.mp3",
    radio: "radio.mp3",
    shutter: "shutter.mp3",
    shutterLong: "shutter-long.mp3",
    whoosh: "whoosh.mp3",
    whooshCine: "whoosh-cine.mp3",
    windSwoosh: "wind-swoosh.mp3",
    alarm: "alarm.mp3",
    buzzer: "buzzer.mp3",
    affirm: "affirm.mp3",
    reject: "reject.mp3",
    crystal: "chime.mp3",
    confirm: "confirm.mp3",
    key: "key.mp3",
    splash: "splash.mp3",
    bubble: "bubble.mp3",
    thunder: "thunder.mp3"
  };
  /* Тики машинки на главной — тот же клик, но заметно тише остальных эффектов.
     Длинные и драматичные сэмплы (радио, гром, алармы) тоже приглушены. */
  var SAMPLE_GAINS = {
    click: 1.8, open: 1.8, close: 1.8, page: 1.8, tick: 0.7, toggle: 1.6,
    found: 1.5, error: 1.3, boot: 1.4, select: 1.6, remove: 1.5, chime: 1.5,
    hint: 1.4, glitch: 1.4, buzz: 1.3, roar: 1.2, radio: 1.0, shutter: 1.6,
    shutterLong: 1.5, whoosh: 1.4, whooshCine: 1.3, windSwoosh: 1.3,
    alarm: 1.0, buzzer: 0.9, affirm: 1.4, reject: 1.3, crystal: 1.4,
    confirm: 1.5, key: 1.6, splash: 1.3, bubble: 1.4, thunder: 0.9
  };
  var KEYS_LIMIT_MS = 1100;
  /* Сэмплы живут в WebAudio-кэше (decodeAudioData): один fetch и один
     раскодированный буфер на файл, воспроизведение — одноразовые
     BufferSource. Ниже по памяти и дешевле на телефоне, чем десятки
     <audio preload="auto"> с собственным медиа-конвейером у каждого. */
  var sampleBuffers = {};
  var sampleLoading = {};
  var sampleBroken = {};
  var PREFETCH = [
    "click", "page", "open", "close", "toggle", "select", "remove", "found",
    "error", "glitch", "boot", "chime", "hint", "key", "shutter", "shutterLong",
    "whoosh", "whooshCine", "windSwoosh", "buzz", "bubble", "splash", "affirm",
    "confirm", "reject"
  ];
  var TONE_SCALE = 6; /* синтез-фолбэк идёт в ту же шину, что и сэмплы */

  var audio = null; /* активный музыкальный элемент: указатель на audioA/audioB */
  var audioTwin = null; /* второй элемент для кроссфейда */
  var fading = []; /* элементы, затухающие после смены трека */
  var ambient = null;
  var ambientLayer = "none";
  var ambientSrc = "";
  var button = null;
  var enabled = true;
  var duck = 1; /* утопление музыки и слоя, пока звучит озвучка */
  var fonEnabled = true; /* общий тумблер фоновой темы */
  var currentTrack = "rain";
  var ambFadeFrame = 0;
  var previewEl = null;
  var previewNotify = null;
  var samplePending = {};
  var saveAt = 0;
  var gestureArmed = false;
  var fxContext = null;
  var fxGain = null;
  var fxCompressor = null;
  var speaking = false;
  var speechToken = 0; /* поколение очереди озвучки: stopSpeech бьёт токен, хвост молчит */
  var voice = null;
  var voiceMode = "solo"; /* solo — только голос, together — голос поверх темы */
  var voicePref = ""; /* выбранный голос, пусто — авто */
  var voiceRate = VOICE_RATE_DEFAULT;
  var masterVolume = DEFAULT_VOLUME;
  var ambEnabled = true;
  var ambGain = 1;
  var musicBus = 1;
  var fxScale = 1;

  function pageName() {
    if (doc.body && doc.body.dataset.page) return doc.body.dataset.page;
    return "home";
  }

  function chapterPart() {
    try {
      var n = parseInt(new URLSearchParams(window.location.search).get("n"), 10);
      var site = window.SITE;
      if (!site || !site.chapters) return 1;
      var chapter = site.chapters.find(function (item) { return item.n === n; });
      return chapter ? Number(chapter.part) || 1 : 1;
    } catch (error) {
      return 1;
    }
  }

  function trackForPage(page) {
    if (page === "home") return "rain-heavy";
    if (page === "chapter") return chapterPart() === 2 ? "machines" : "rain-heavy";
    if (page === "library" || page === "book") return "paper";
    if (page === "gallery") return "neon";
    if (page === "about") return "signal";
    if (page === "credits") return "paper";
    if (page === "world" || page === "characters" || page === "locations" || page === "corporations" ||
        page === "implants" || page === "weapons" || page === "dossier" ||
        page === "glossary" || page === "timeline") {
      return "city-night";
    }
    /* Разрез города — старый мягкий дождь: он тише «тяжёлого» и не спорит
       с подписями схемы. */
    if (page === "map") return "rain";
    if (page === "graph") return "weave";
    if (page === "404") return "station";
    if (page === "publishers" || page === "pitch") return "industry";
    if (page === "support") return "sea";
    /* Стенд звука: тема не запускается сама, чтобы не мешала проверке
       эффектов; темы включаются явно кнопками «Пуск» и сценами. */
    if (page === "sounds") return "";
    return "industry";
  }

  /* Второй амбиент-слой: тихий фоновый звук поверх основного трека.
     В чтении слой растёт вместе с романом: части 1 — чистая бумага,
     часть 2 — низкий гул, часть 3 — дрон. */
  function chapterNumber() {
    if (pageName() !== "chapter") return 0;
    try {
      var n = parseInt(new URLSearchParams(window.location.search).get("n"), 10);
      return isNaN(n) ? 0 : n;
    } catch (error) { return 0; }
  }

  function layerForPage(page) {
    if (page === "dossier") return "siren-far";
    if (page === "chapter") {
      var n = chapterNumber();
      if (n >= 24 && n <= 34) return "drone";
      if (n >= 12 && n <= 23) return "hum-low";
      return "none";
    }
    return "none";
  }

  function readEnabled() {
    try {
      var stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "0") return false;
      if (stored === "1") return true;
    } catch (error) { /* локальное хранилище может быть недоступно */ }
    /* Звук включается только явным согласием: до клика аудио не грузится. */
    return false;
  }

  function writeEnabled(value) {
    try { window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0"); } catch (error) { /* без хранилища */ }
  }

  function readVolume() {
    try {
      var stored = parseFloat(window.localStorage.getItem(VOLUME_KEY));
      if (isFinite(stored) && stored >= 0 && stored <= 1) return stored;
    } catch (error) { /* без хранилища */ }
    return DEFAULT_VOLUME;
  }

  function writeVolume(value) {
    try { window.localStorage.setItem(VOLUME_KEY, String(value)); } catch (error) { /* без хранилища */ }
  }

  function readAmbEnabled() {
    try {
      var stored = window.localStorage.getItem(AMB_KEY);
      if (stored === "0") return false;
      if (stored === "1") return true;
    } catch (error) { /* без хранилища */ }
    return true;
  }

  function writeAmbEnabled(value) {
    try { window.localStorage.setItem(AMB_KEY, value ? "1" : "0"); } catch (error) { /* без хранилища */ }
  }

  function readFonEnabled() {
    try {
      var stored = window.localStorage.getItem(FON_KEY);
      if (stored === "0") return false;
      if (stored === "1") return true;
    } catch (error) { /* без хранилища */ }
    return true;
  }

  function writeFonEnabled(value) {
    try { window.localStorage.setItem(FON_KEY, value ? "1" : "0"); } catch (error) { /* без хранилища */ }
  }

  function readAmbGain() {
    try {
      var stored = parseFloat(window.localStorage.getItem(AMB_GAIN_KEY));
      if (isFinite(stored) && stored > 0 && stored <= 1.5) return stored;
    } catch (error) { /* без хранилища */ }
    return 1;
  }

  function writeAmbGain(value) {
    try { window.localStorage.setItem(AMB_GAIN_KEY, String(value)); } catch (error) { /* без хранилища */ }
  }

  function readBusGain(key) {
    try {
      var stored = parseFloat(window.localStorage.getItem(key));
      if (stored === 0) return 0;
      if (isFinite(stored) && stored > 0 && stored <= 1.5) return stored;
    } catch (error) { /* без хранилища */ }
    return 1;
  }

  function writeBusGain(key, value) {
    try { window.localStorage.setItem(key, String(value)); } catch (error) { /* без хранилища */ }
  }

  function readVoiceMode() {
    try {
      var stored = window.localStorage.getItem(VOICE_MODE_KEY);
      if (stored === "together" || stored === "solo") return stored;
    } catch (error) { /* без хранилища */ }
    return "solo";
  }

  function writeVoiceMode(value) {
    try { window.localStorage.setItem(VOICE_MODE_KEY, value); } catch (error) { /* без хранилища */ }
  }

  function readVoicePref() {
    try {
      var stored = window.localStorage.getItem(VOICE_NAME_KEY);
      if (typeof stored === "string") return stored;
    } catch (error) { /* без хранилища */ }
    return "";
  }

  function writeVoicePref(value) {
    try { window.localStorage.setItem(VOICE_NAME_KEY, value || ""); } catch (error) { /* без хранилища */ }
  }

  function readVoiceRate() {
    try {
      var stored = parseFloat(window.localStorage.getItem(VOICE_RATE_KEY));
      if (isFinite(stored) && stored >= 0.7 && stored <= 1.3) return stored;
    } catch (error) { /* без хранилища */ }
    return VOICE_RATE_DEFAULT;
  }

  function writeVoiceRate(value) {
    try { window.localStorage.setItem(VOICE_RATE_KEY, String(value)); } catch (error) { /* без хранилища */ }
  }

  function musicLevel() { return MUSIC_BASE * musicBus * masterVolume; }
  function layerLevel() { return LAYER_BASE * ambGain * masterVolume; }
  function effectLevel() { return EFFECT_BASE * fxScale * masterVolume; }
  /* Голос идёт по общей громкости: кнопка «Звук» глушит музыку, эффекты и речь
     разом. Явное «Озвучить» включает звук, если он был выключен. */
  function voiceLevel() { return VOICE_BASE * masterVolume; }
  function previewVolume() { return enabled ? Math.min(1, 0.9 * masterVolume) : 0; }
  function ambientTarget() { return enabled && fonEnabled && ambEnabled && ambientLayer !== "none" ? layerLevel() * duck : 0; }

  /* Настройки второго слоя: вкл/выкл и громкость слоя — независимо от общей громкости. */
  function setAmbEnabled(value) {
    ambEnabled = !!value;
    writeAmbEnabled(ambEnabled);
    if (!ambient) return;
    if (ambEnabled && enabled && fonEnabled && masterVolume > 0 && ambientLayer !== "none") playAmbient();
    else if (!ambEnabled) stopAmbient();
  }

  /* Общий тумблер фоновой темы: глушит и тему, и второй слой целиком.
     Выбор трека при выключенном тумблере запоминается — включение вернёт звук. */
  function setFonEnabled(value) {
    fonEnabled = !!value;
    writeFonEnabled(fonEnabled);
    if (!fonEnabled) {
      cancelFade(audio);
      killFading();
      if (audio) {
        try { audio.currentTime = 0; } catch (error) { /* метаданные ещё не готовы */ }
        audio.pause();
      }
      stopAmbient();
    } else if (enabled) {
      play();
      playAmbient();
      applyVolumes();
    }
    syncMixerControls();
    notifySoundChange();
  }

  function setAmbGain(value) {
    value = Number(value);
    if (!isFinite(value)) return;
    ambGain = Math.max(0, Math.min(1.5, value));
    writeAmbGain(ambGain);
    applyVolumes();
    syncMixerControls();
  }

  /* Шины микшера: громкость фоновой музыки и эффектов — независимо от общей. */
  function setMusicGain(value) {
    value = Number(value);
    if (!isFinite(value)) return;
    musicBus = Math.max(0, Math.min(1.5, value));
    writeBusGain(MUSIC_GAIN_KEY, musicBus);
    applyVolumes();
    if (enabled && masterVolume > 0 && musicBus > 0 && audio && audio.paused) play();
    syncMixerControls();
  }

  function setFxGain(value) {
    value = Number(value);
    if (!isFinite(value)) return;
    fxScale = Math.max(0, Math.min(1.5, value));
    writeBusGain(FX_GAIN_KEY, fxScale);
    applyVolumes();
    syncMixerControls();
  }

  function syncMixerControls() {
    [["musicBus", musicBus, "[data-music-gain]"], ["fxScale", fxScale, "[data-fx-gain]"], ["ambGain", ambGain, "[data-amb-gain]"]].forEach(function (pair) {
      var percent = Math.round(pair[1] * 100);
      doc.querySelectorAll(pair[2]).forEach(function (input) {
        input.style.setProperty("--volume", percent + "%");
        if (input.value !== String(percent)) input.value = String(percent);
        var output = input.parentElement.querySelector("output");
        var text = percent + "%";
        if (output && output.textContent !== text) output.textContent = text;
      });
    });
    syncVoiceControls();
  }

  function syncVolumeControls() {
    var percent = Math.round(masterVolume * 100);
    doc.querySelectorAll("[data-volume]").forEach(function (input) {
      input.style.setProperty("--volume", percent + "%");
      if (input.value !== String(percent)) input.value = String(percent);
    });
    doc.querySelectorAll("[data-volume-value]").forEach(function (output) {
      var text = percent + "%";
      if (output.textContent !== text) output.textContent = text;
    });
  }

  /* Полная синхронизация: общая громкость, шины микшера и озвучка.
     Нужна после пересборки страницы, микшера и стенда. */
  function syncAllControls() {
    syncVolumeControls();
    syncMixerControls();
  }

  function applyVolumes() {
    cancelFade(audio);
    if (audio) audio.volume = enabled && fonEnabled ? musicLevel() * duck : 0;
    if (ambient) {
      var target = ambientTarget();
      if (ambFadeFrame) stopAmbientFade();
      ambient.volume = ambient.paused ? 0 : target;
    }
    if (previewEl) previewEl.volume = previewVolume();
    if (voiceAudio) voiceAudio.volume = voiceLevel();
    if (fxGain && fxContext) {
      fxGain.gain.setTargetAtTime(effectLevel(), fxContext.currentTime, 0.015);
    }
  }

  /* Речь поверх музыки: тема и слой утапливаются до 30% и возвращаются после. */
  function setDuck(value) {
    if (duck === value) return;
    duck = value;
    applyVolumes();
  }

  function setVolume(value) {
    value = Number(value);
    if (!isFinite(value)) return;
    masterVolume = Math.max(0, Math.min(1, value));
    writeVolume(masterVolume);
    applyVolumes();
    if (enabled && masterVolume > 0 && audio && audio.paused) play();
    syncVolumeControls();
  }

  function readSession(key) {
    try { return window.sessionStorage.getItem(key); } catch (error) { return null; }
  }

  function writeSession(key, value) {
    try { window.sessionStorage.setItem(key, value); } catch (error) { /* без хранилища */ }
  }

  function updateButton() {
    if (!button) return;
    button.setAttribute("aria-pressed", enabled ? "true" : "false");
    button.setAttribute("aria-label", enabled ? "Выключить звук" : "Включить звук");
    button.title = enabled ? "Выключить музыку и эффекты" : "Включить музыку и эффекты";
    if (enabled) button.classList.remove("is-muted");
    else button.classList.add("is-muted");
  }

  /* Анимация плавности живёт на самом элементе: при быстрой смене сцен
     элемент может вернуться в активные, и старое затухание не должно
     погасить уже новый трек. */
  function cancelFade(el) {
    if (!el) return;
    if (el.__fadeFrame) {
      window.cancelAnimationFrame(el.__fadeFrame);
      el.__fadeFrame = 0;
    }
    var at = fading.indexOf(el);
    if (at !== -1) fading.splice(at, 1);
  }

  function fadeTo(target, duration) {
    if (!audio) return;
    var el = audio;
    cancelFade(el);
    var start = el.volume;
    var started = window.performance.now();
    function step(now) {
      if (el !== audio) {
        el.__fadeFrame = 0;
        return;
      }
      var progress = Math.min(1, (now - started) / duration);
      var value = start + (target - start) * progress;
      el.volume = Math.max(0, Math.min(1, value));
      if (progress < 1) el.__fadeFrame = window.requestAnimationFrame(step);
      else el.__fadeFrame = 0;
    }
    el.__fadeFrame = window.requestAnimationFrame(step);
  }

  /* Затухание уходящего элемента: отдельная от fadeTo анимация,
     чтобы старый трек молчал к моменту, когда новый набрал громкость. */
  function fadeOutAndStop(el, duration) {
    cancelFade(el);
    var start = el.volume;
    var started = window.performance.now();
    fading.push(el);
    function step(now) {
      if (fading.indexOf(el) === -1) {
        el.__fadeFrame = 0;
        return;
      }
      var p = Math.min(1, (now - started) / duration);
      el.volume = Math.max(0, start * (1 - p));
      if (p < 1) {
        el.__fadeFrame = window.requestAnimationFrame(step);
      } else {
        el.__fadeFrame = 0;
        el.pause();
        try { el.currentTime = 0; } catch (error) { /* метаданные ещё не готовы */ }
        var at = fading.indexOf(el);
        if (at !== -1) fading.splice(at, 1);
      }
    }
    el.__fadeFrame = window.requestAnimationFrame(step);
  }

  /* Принудительный тихий стоп всех уходящих элементов: выключение звука,
     стоп сцены, уход вкладки — старый трек не должен доигрывать в тени. */
  function killFading() {
    fading.slice().forEach(function (el) {
      cancelFade(el);
      el.volume = 0;
      el.pause();
      try { el.currentTime = 0; } catch (error) { /* метаданные ещё не готовы */ }
    });
    fading = [];
  }

  /* Превью файла на аудио-стенде: слушается через ту же общую громкость,
     останавливается при выключении звука и не живёт поверх перехода. */
  function previewStop(notify) {
    if (!previewEl) return;
    var el = previewEl;
    var callback = previewNotify;
    previewEl = null;
    previewNotify = null;
    try {
      el.pause();
      el.currentTime = 0;
    } catch (error) { /* элемент уже без источника */ }
    if (notify && callback) callback("stop");
  }

  function previewPlay(url, notify) {
    previewStop(true);
    var resume = !!(audio && !audio.paused && enabled && fonEnabled && currentTrack);
    if (!enabled) setEnabled(true);
    if (!url) {
      if (resume) play();
      return;
    }
    /* «Одновременно играет один файл»: на время превью тема и слой молчат,
       после конца файла фон возвращается, ручной стоп — нет. */
    if (audio) audio.pause();
    stopAmbient();
    var el = new Audio(url);
    el.preload = "auto";
    el.volume = previewVolume();
    previewEl = el;
    previewNotify = typeof notify === "function" ? notify : null;
    function finish(reason) {
      if (previewEl !== el) return;
      previewEl = null;
      previewNotify = null;
      if (reason === "ended" && resume && enabled && fonEnabled && currentTrack && audio && audio.paused) play();
      if (notify) notify(reason);
    }
    el.addEventListener("ended", function () { finish("ended"); });
    el.addEventListener("error", function () { finish("error"); });
    var promise = el.play();
    if (promise && promise.catch) promise.catch(function () { finish("error"); });
  }

  /* Кроссфейд при смене трека «на ходу»: активный элемент уходит в
     затухание, его двойник берёт новый трек и набирает громкость.
     Смена беззвучного элемента — обычная подмена src, без церемоний. */
  function swapMusic() {
    var old = audio;
    audio = audioTwin;
    audioTwin = old;
    cancelFade(audio);
    if (old && !old.paused && old.volume > 0.02) {
      fadeOutAndStop(old, 1200);
    }
    return old;
  }

  function saveState() {
    if (!audio) return;
    writeSession(TRACK_KEY, currentTrack);
    writeSession(TIME_KEY, String(audio.currentTime || 0));
  }

  /* Стенд и другие слушатели узнают о смене трека, слоя или тумблера фона
     даже тогда, когда её сделали не кнопкой сцены. */
  function notifySoundChange() {
    try {
      doc.dispatchEvent(new window.CustomEvent("sol:soundchange"));
    } catch (error) { /* среда без CustomEvent — молча */ }
  }

  function armGesture() {
    if (gestureArmed) return;
    gestureArmed = true;
    function wake() {
      doc.removeEventListener("pointerdown", wake, true);
      doc.removeEventListener("keydown", wake, true);
      doc.removeEventListener("touchstart", wake, true);
      gestureArmed = false;
      if (!enabled) return;
      prefetchSamples();
      play();
    }
    doc.addEventListener("pointerdown", wake, true);
    doc.addEventListener("keydown", wake, true);
    doc.addEventListener("touchstart", wake, true);
  }

  function stopAmbientFade() {
    if (ambFadeFrame) {
      window.cancelAnimationFrame(ambFadeFrame);
      ambFadeFrame = 0;
    }
  }

  function stopAmbient() {
    stopAmbientFade();
    if (ambient) {
      ambient.volume = 0;
      ambient.pause();
    }
  }

  function fadeAmbient(target, duration) {
    if (!ambient) return;
    stopAmbientFade();
    var start = ambient.volume;
    var started = window.performance.now();
    function step(now) {
      var p = Math.min(1, (now - started) / Math.max(1, duration));
      ambient.volume = Math.max(0, Math.min(1, start + (target - start) * p));
      if (p < 1) ambFadeFrame = window.requestAnimationFrame(step);
      else ambFadeFrame = 0;
    }
    ambFadeFrame = window.requestAnimationFrame(step);
  }

  function playAmbient() {
    ensureSources();
    if (!ambient || ambientLayer === "none" || !ambEnabled || !fonEnabled || !enabled) return;
    var target = layerLevel() * duck;
    if (ambient.paused) {
      ambient.volume = 0;
      var promise = ambient.play();
      if (promise && promise.catch) {
        promise.catch(function () { /* автоплей ещё не разрешён — слой догонит при первом жесте */ });
      }
      fadeAmbient(target, 1400);
    } else {
      stopAmbientFade();
      ambient.volume = target;
    }
  }

  /* Системный плеер: название трека и кнопки play/pause наушников. */
  function syncMediaSession() {
    if (!window.MediaMetadata || !window.navigator || !("mediaSession" in window.navigator)) return;
    try {
      window.navigator.mediaSession.metadata = new window.MediaMetadata({
        title: TRACK_TITLES[currentTrack] || "Соляной протокол",
        artist: "Даро — архив Кассии"
      });
    } catch (error) { /* нет контекста — молча */ }
  }

  /* Источники назначаются только после согласия: до включения звука
     страница не делает ни одного аудио-запроса. */
  function ensureSources() {
    if (!audio) return;
    if (currentTrack && tracks[currentTrack] && !audio.getAttribute("src")) {
      audio.src = tracks[currentTrack];
    }
    if (ambient && ambientLayer !== "none" && tracks[ambientLayer] && !ambient.getAttribute("src")) {
      ambientSrc = tracks[ambientLayer];
      ambient.src = ambientSrc;
    }
  }

  function play() {
    if (!audio || !enabled || masterVolume <= 0 || !fonEnabled || !currentTrack || !tracks[currentTrack]) return;
    ensureSources();
    var level = musicLevel() * duck;
    if (audio.paused) {
      if (!audio.currentTime || audio.currentTime < 0.05) audio.volume = 0;
      var promise = audio.play();
      if (promise && promise.catch) {
        promise.catch(function () {
          if (button) {
            button.classList.add("is-blocked");
            button.title = "Нажмите, чтобы включить звук";
          }
          armGesture();
        });
      }
      fadeTo(level, 950);
    } else {
      audio.volume = level;
    }
    playAmbient();
    if (button) button.classList.remove("is-blocked");
    syncMediaSession();
  }

  function setLayer(name) {
    var next = name && tracks[name] ? name : "none";
    if (next === ambientLayer) return;
    ambientLayer = next;
    if (ambient) {
      if (next === "none") stopAmbient();
      else if (ambientSrc !== tracks[next]) {
        ambientSrc = tracks[next];
        stopAmbientFade();
        if (enabled) ambient.src = ambientSrc;
      }
      if (next !== "none") {
        if (enabled && ambEnabled && fonEnabled && masterVolume > 0) playAmbient();
        else {
          stopAmbientFade();
          ambient.volume = 0;
        }
      }
    }
    notifySoundChange();
  }

  /* Тихая предзагрузка: файл кладётся в кэш браузера без воспроизведения. */
  var preloadEl = null;

  function preloadTrack(name) {
    if (!enabled || !tracks[name]) return;
    if (!preloadEl) {
      preloadEl = doc.createElement("audio");
      preloadEl.preload = "auto";
      preloadEl.setAttribute("aria-hidden", "true");
      preloadEl.volume = 0;
      doc.body.appendChild(preloadEl);
    }
    if (preloadEl.dataset.t !== name) {
      preloadEl.dataset.t = name;
      preloadEl.src = tracks[name];
      preloadEl.load();
    }
  }

  function setTrack(name, layer) {
    if (layer !== undefined) setLayer(layer);
    if (!tracks[name] || name === currentTrack) return;
    currentTrack = name;
    notifySoundChange();
    if (!audio) return;
    var wasPlaying = enabled && fonEnabled && masterVolume > 0 && !audio.paused && audio.volume > 0.02;
    if (wasPlaying) {
      swapMusic();
      audio.src = tracks[name];
      audio.volume = 0;
      play();
    } else {
      cancelFade(audio);
      killFading();
      if (enabled) {
        audio.src = tracks[name];
        audio.volume = 0;
        play();
      }
    }
  }

  /* Явный стоп темы и слоя: повторный клик по активной сцене на стенде. */
  function stopTrack() {
    currentTrack = "";
    if (audio) {
      cancelFade(audio);
      try { audio.currentTime = 0; } catch (error) { /* метаданные ещё не готовы */ }
      audio.pause();
    }
    killFading();
    setLayer("none");
    notifySoundChange();
  }

  function setEnabled(value) {
    enabled = !!value;
    writeEnabled(enabled);
    updateButton();
    if (enabled) {
      ensureSources();
      prefetchSamples();
      play();
    } else {
      stopSpeech(false);
      stopVoiceBook();
      previewStop(true);
      fadeTo(0, 320);
      killFading();
      if (ambient && !ambient.paused) fadeAmbient(0, 320);
      window.setTimeout(function () {
        if (!enabled) {
          if (audio) {
            audio.volume = 0;
            audio.pause();
          }
          if (ambient) {
            ambient.volume = 0;
            ambient.pause();
          }
        }
      }, 340);
    }
  }

  function onTimeUpdate() {
    if (!audio) return;
    var now = Date.now();
    if (now - saveAt < 2500) return;
    saveAt = now;
    saveState();
  }

  function onVisibility() {
    if (!audio) return;
    if (doc.hidden) {
      saveState();
      cancelFade(audio);
      killFading();
      audio.pause();
      stopAmbient();
      stopSpeech(false);
      previewStop(true);
    } else if (enabled) {
      play();
    }
  }

  function restorePosition() {
    var savedTrack = readSession(TRACK_KEY);
    var savedTime = parseFloat(readSession(TIME_KEY) || "0");
    if (savedTrack !== currentTrack || !isFinite(savedTime) || savedTime <= 0) return;
    function apply() {
      try {
        if (isFinite(audio.duration) && audio.duration > 0) {
          audio.currentTime = savedTime % audio.duration;
        }
      } catch (error) { /* метаданные ещё не готовы */ }
    }
    if (audio.readyState >= 1) apply();
    else audio.addEventListener("loadedmetadata", apply, { once: true });
  }

  function ensureFx() {
    if (!enabled) return null;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!fxContext) {
      fxContext = new Ctx();
      fxGain = fxContext.createGain();
      fxGain.gain.value = effectLevel();
      fxCompressor = fxContext.createDynamicsCompressor();
      fxCompressor.threshold.value = -12;
      fxCompressor.knee.value = 6;
      fxCompressor.ratio.value = 6;
      fxCompressor.attack.value = 0.003;
      fxCompressor.release.value = 0.25;
      fxGain.connect(fxCompressor);
      fxCompressor.connect(fxContext.destination);
    }
    if (fxContext.state === "suspended") fxContext.resume();
    return fxContext;
  }

  function tone(freq, duration, options) {
    var ctx = ensureFx();
    if (!ctx) return;
    options = options || {};
    var start = ctx.currentTime + (options.delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = options.type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    if (options.end) osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.end), start + duration);
    var peak = Math.max(0.0001, (options.gain || 0.1) * TONE_SCALE);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(fxGain);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  var noiseBuffers = {};

  function noise(duration, gainValue) {
    var ctx = ensureFx();
    if (!ctx) return;
    var length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    var buffer = noiseBuffers[length];
    if (!buffer) {
      buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      noiseBuffers[length] = buffer;
    }
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1150;
    filter.Q.value = 0.7;
    var gain = ctx.createGain();
    gain.gain.value = gainValue * TONE_SCALE;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(fxGain);
    src.start();
  }

  function loadSample(name) {
    /* Возвращает промис с AudioBuffer или null (сбой сети/декодирования). */
    var file = SAMPLES[name];
    if (!file || sampleBroken[name]) return Promise.resolve(null);
    if (sampleBuffers[name]) return Promise.resolve(sampleBuffers[name]);
    if (sampleLoading[name]) return sampleLoading[name];
    var ctx = ensureFx();
    if (!ctx) return Promise.resolve(null);
    sampleLoading[name] = window.fetch(SAMPLE_BASE + file, { cache: "force-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.arrayBuffer();
      })
      .then(function (raw) { return ctx.decodeAudioData(raw); })
      .then(function (buffer) {
        sampleBuffers[name] = buffer;
        delete sampleLoading[name];
        return buffer;
      })
      .catch(function () {
        sampleBroken[name] = true;
        delete sampleLoading[name];
        return null;
      });
    return sampleLoading[name];
  }

  function prefetchSamples() {
    /* Основные интерфейсные сэмплы тянутся после первого жеста, чтобы
       первый клик не молчал и не ждал сети. */
    PREFETCH.forEach(function (name) { loadSample(name); });
  }

  function playSample(name, options) {
    var file = SAMPLES[name];
    if (!file || sampleBroken[name]) return false;
    var ctx = ensureFx();
    if (!ctx) return false;
    var buffer = sampleBuffers[name];
    if (!buffer) {
      /* Первый проигрыш может застигнуть загрузку: запоминаем один
         отложенный запуск на сэмпл, чтобы спам кликов не сыграл пачкой. */
      if (!samplePending[name]) {
        samplePending[name] = true;
        loadSample(name).then(function (ready) {
          delete samplePending[name];
          if (ready && enabled && masterVolume > 0) playSample(name, options);
        });
      }
      return true;
    }
    var source = ctx.createBufferSource();
    source.buffer = buffer;
    var gain = ctx.createGain();
    var scale = options && isFinite(options.gainScale) ? options.gainScale : 1;
    var level = Math.min(1.5, (SAMPLE_GAINS[name] || 1.8) * scale);
    gain.gain.value = level;
    source.connect(gain);
    gain.connect(fxGain);
    if (name === "click" || name === "tick") {
      source.playbackRate.value = 0.96 + Math.random() * 0.08;
    } else if (name === "page" || name === "key") {
      source.playbackRate.value = 0.98 + Math.random() * 0.04;
    }
    if (name === "page") {
      /* Клавиши не рубятся посреди удара: короткий спад громкости, потом стоп. */
      var start = ctx.currentTime + 0.01;
      var fadeAt = start + KEYS_LIMIT_MS / 1000;
      gain.gain.setValueAtTime(level, fadeAt);
      gain.gain.linearRampToValueAtTime(0.0001, fadeAt + 0.13);
      source.start(start);
      source.stop(fadeAt + 0.15);
    } else {
      source.start(ctx.currentTime + 0.01);
    }
    source.onended = function () {
      source.disconnect();
      gain.disconnect();
    };
    return true;
  }

  function effect(name, options) {
    if (!enabled || masterVolume <= 0) return;
    if (playSample(name, options)) return;
    if (name === "tick") {
      tone(1350, 0.025, { type: "square", gain: 0.02, end: 1100 });
    } else if (name === "click") {
      tone(880, 0.055, { type: "triangle", gain: 0.075, end: 620 });
    } else if (name === "open") {
      tone(520, 0.12, { type: "sine", gain: 0.07, end: 760 });
      tone(760, 0.09, { type: "sine", gain: 0.045, delay: 0.055 });
    } else if (name === "close") {
      tone(640, 0.12, { type: "sine", gain: 0.065, end: 400 });
    } else if (name === "toggle") {
      tone(440, 0.06, { type: "square", gain: 0.045 });
      tone(660, 0.06, { type: "square", gain: 0.035, delay: 0.065 });
    } else if (name === "page") {
      noise(0.075, 0.035);
      tone(220, 0.12, { type: "sine", gain: 0.035, end: 170 });
    } else if (name === "search") {
      noise(0.045, 0.022);
      tone(1180, 0.04, { type: "sine", gain: 0.03 });
    } else if (name === "found") {
      tone(880, 0.09, { type: "sine", gain: 0.05 });
      tone(1320, 0.12, { type: "sine", gain: 0.04, delay: 0.07 });
    } else if (name === "error") {
      tone(170, 0.2, { type: "sawtooth", gain: 0.04, end: 120 });
    } else if (name === "voice") {
      tone(660, 0.07, { type: "sine", gain: 0.045 });
      tone(990, 0.08, { type: "sine", gain: 0.03, delay: 0.07 });
    }
  }

  function hasSpeech() {
    return !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
  }

  function voiceScore(item) {
    var score = 0;
    if (/^ru-RU/i.test(item.lang)) score += 4;
    if (item.localService) score += 3;
    if (/natural|neural/i.test(item.name)) score += 1;
    return score;
  }

  function russianVoices() {
    if (!hasSpeech()) return [];
    var list = (window.speechSynthesis.getVoices() || []).filter(function (item) { return /^ru/i.test(item.lang); });
    return list.sort(function (a, b) { return voiceScore(b) - voiceScore(a); });
  }

  function pickVoice() {
    if (!hasSpeech()) return null;
    var voices = russianVoices();
    if (!voices.length) return null;
    if (voicePref) {
      var chosen = voices.find(function (item) { return item.name === voicePref; });
      if (chosen) return chosen;
    }
    return voices[0];
  }

  function setVoiceMode(value) {
    voiceMode = value === "together" ? "together" : "solo";
    writeVoiceMode(voiceMode);
    syncVoiceControls();
  }

  function setVoicePref(value) {
    voicePref = String(value || "");
    writeVoicePref(voicePref);
    voice = pickVoice();
    syncVoiceControls();
  }

  function setVoiceRate(value) {
    value = Number(value);
    if (!isFinite(value)) return;
    voiceRate = Math.max(0.7, Math.min(1.3, value));
    writeVoiceRate(voiceRate);
    syncVoiceControls();
  }

  function syncVoiceControls() {
    doc.querySelectorAll("[data-voice-mode]").forEach(function (select) {
      if (select.value !== voiceMode) select.value = voiceMode;
    });
    var list = russianVoices();
    var signature = list.map(function (item) { return item.name; }).join("|");
    doc.querySelectorAll("[data-voice-pick]").forEach(function (select) {
      if (select.dataset.signature !== signature) {
        select.dataset.signature = signature;
        select.textContent = "";
        var auto = doc.createElement("option");
        auto.value = "";
        auto.textContent = "Авто";
        select.appendChild(auto);
        list.forEach(function (item) {
          var option = doc.createElement("option");
          option.value = item.name;
          option.textContent = item.name;
          select.appendChild(option);
        });
      }
      if (select.value !== voicePref) select.value = voicePref;
    });
    var ratePercent = Math.round(voiceRate * 100);
    doc.querySelectorAll("[data-voice-rate]").forEach(function (input) {
      var fill = Math.round(((ratePercent - 70) / 60) * 100);
      input.style.setProperty("--volume", fill + "%");
      if (input.value !== String(ratePercent)) input.value = String(ratePercent);
      var output = input.parentElement.querySelector("output");
      var text = ratePercent + "%";
      if (output && output.textContent !== text) output.textContent = text;
    });
  }

  function cleanSpeech(text) {
    return String(text || "")
      .replace(/\r/g, "")
      .replace(/\*\*\*/g, ". ")
      .replace(/^-\s+/gm, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function markVoiceButtons(active, source) {
    doc.querySelectorAll("[data-voice-chapter], [data-voice-kind]").forEach(function (item) {
      if (active && source && item !== source) {
        /* Играет одна озвучка: чужие кнопки сбрасываем, не помечаем. */
        item.setAttribute("aria-pressed", "false");
        if (item.dataset.defaultLabel) item.textContent = item.dataset.defaultLabel;
        item.classList.remove("is-speaking");
        return;
      }
      item.setAttribute("aria-pressed", active ? "true" : "false");
      if (active) {
        if (!item.dataset.defaultLabel) item.dataset.defaultLabel = item.textContent;
        item.textContent = "Остановить";
        item.classList.add("is-speaking");
      } else {
        if (item.dataset.defaultLabel) item.textContent = item.dataset.defaultLabel;
        item.classList.remove("is-speaking");
      }
    });
  }

  function clearVoiceTrace() {
    doc.querySelectorAll(".reader-text p.is-voicing").forEach(function (item) {
      item.classList.remove("is-voicing");
    });
    doc.querySelectorAll(".voice-progress").forEach(function (item) {
      item.textContent = "";
    });
  }

  function stopSpeech(withSound) {
    speechToken += 1;
    if (hasSpeech()) window.speechSynthesis.cancel();
    speaking = false;
    markVoiceButtons(false);
    clearVoiceTrace();
    setDuck(1);
    if (withSound) effect("close");
  }

  /* Озвучка длинных текстов: у ряда браузеров utterance обрезается молча
     (лимит ~15–32 тыс. символов; глава 12 — 15,6 тыс.). Режем по
     предложениям на части до SPEECH_CHUNK и играем очередью. */
  var SPEECH_CHUNK = 2200;

  function splitSpeech(clean) {
    if (clean.length <= SPEECH_CHUNK) return [clean];
    var parts = [];
    var rest = clean;
    while (rest.length > SPEECH_CHUNK) {
      var cut = rest.lastIndexOf(". ", SPEECH_CHUNK);
      if (cut < SPEECH_CHUNK * 0.4) cut = rest.indexOf(". ", SPEECH_CHUNK * 0.4);
      if (cut < 0) cut = SPEECH_CHUNK;
      parts.push(rest.slice(0, cut + 1));
      rest = rest.slice(cut + 1);
    }
    if (rest.trim()) parts.push(rest);
    return parts;
  }

  function buildUtterance(text) {
    var utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = "ru-RU";
    utterance.rate = voiceRate;
    utterance.pitch = 1;
    utterance.volume = voiceLevel();
    if (voice) utterance.voice = voice;
    return utterance;
  }

  /* Озвучка главы по абзацам читалки: подсветка читаемого абзаца,
     автопрокрутка к нему и счётчик прогресса. Возвращает false,
     если абзацев нет — вызывающий код падает на старую озвучку целиком. */
  function speakReader(sourceButton) {
    var container = doc.querySelector(".reader-text");
    if (!container) return false;
    var nodes = Array.prototype.slice.call(container.querySelectorAll("p"));
    if (nodes.length < 2) return false;
    var queue = [];
    nodes.forEach(function (node) {
      var text = cleanSpeech(node.textContent);
      if (!text) return;
      splitSpeech(text).forEach(function (chunk) {
        queue.push({ text: chunk, node: node });
      });
    });
    if (!queue.length) return false;
    if (!enabled) setEnabled(true);
    if (!hasSpeech()) {
      effect("error");
      return true;
    }
    stopSpeech(false);
    if (voiceMode !== "together") setDuck(0);
    if (!voice) voice = pickVoice();
    var token = speechToken;
    var index = 0;
    var current = null;
    var progress = sourceButton && sourceButton.parentElement
      ? sourceButton.parentElement.querySelector(".voice-progress")
      : null;
    if (!progress && sourceButton) {
      sourceButton.insertAdjacentHTML("afterend", '<p class="voice-progress meta" aria-live="polite"></p>');
      progress = sourceButton.parentElement.querySelector(".voice-progress");
    }
    var paraTotal = nodes.length;
    function clearCurrent() {
      if (current) current.classList.remove("is-voicing");
      current = null;
    }
    function cleanup() {
      clearCurrent();
      speaking = false;
      markVoiceButtons(false);
      setDuck(1);
      if (sourceButton) sourceButton.classList.remove("is-speaking");
      if (progress) progress.textContent = "";
    }
    function next() {
      if (token !== speechToken) return;
      if (index >= queue.length) { cleanup(); return; }
      var item = queue[index++];
      var utterance = buildUtterance(item.text);
      utterance.onstart = function () {
        if (token !== speechToken) return;
        if (!speaking) {
          speaking = true;
          markVoiceButtons(true, sourceButton);
          if (voiceMode === "together") {
            setDuck(VOICE_DUCK);
            if (enabled && fonEnabled && masterVolume > 0 && currentTrack && tracks[currentTrack]) {
              if (audio && audio.paused) play();
              if (ambEnabled && ambientLayer !== "none" && ambient && ambient.paused) playAmbient();
              applyVolumes();
            }
          } else {
            setDuck(0);
          }
          if (sourceButton) sourceButton.classList.add("is-speaking");
        }
        if (item.node !== current) {
          clearCurrent();
          current = item.node;
          current.classList.add("is-voicing");
          var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          try { current.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" }); } catch (err) {}
          if (progress) {
            var n = nodes.indexOf(item.node) + 1;
            progress.textContent = "Абзац " + n + " из " + paraTotal;
          }
        }
      };
      utterance.onend = next;
      utterance.onerror = cleanup;
      window.speechSynthesis.speak(utterance);
    }
    next();
    effect("hint");
    return true;
  }

  /* Аудиокнига: готовые записи глав в assets/audio/voice/chNN.mp3.
     Файлы не обязательны: кнопка «Слушать главу» появляется только
     когда запись существует (тихая HEAD-проверка). file:// и отказ
     сети считаются «записи нет». */
  var voiceAudio = null;
  var voiceAudioN = 0;
  var voiceProbed = {};

  function voiceFile(n) { return "assets/audio/voice/ch" + ("0" + Number(n)).slice(-2) + ".mp3"; }

  function probeVoice(n) {
    if (voiceProbed[n] !== undefined) return Promise.resolve(voiceProbed[n]);
    if (!window.fetch || !/^https?:/.test(window.location.href)) return Promise.resolve(false);
    return window.fetch(voiceFile(n), { method: "HEAD" }).then(function (res) {
      voiceProbed[n] = !!res.ok;
      return voiceProbed[n];
    }).catch(function () { return false; });
  }

  function voiceAudioLabel(button, text) {
    if (!button.dataset.defaultAudioLabel) button.dataset.defaultAudioLabel = button.textContent;
    button.textContent = text || button.dataset.defaultAudioLabel;
  }

  function setVoiceProgress(button, text) {
    var progress = button && button.parentElement ? button.parentElement.querySelector(".voice-progress") : null;
    if (!progress && button) {
      button.insertAdjacentHTML("afterend", '<p class="voice-progress meta" aria-live="polite"></p>');
      progress = button.parentElement.querySelector(".voice-progress");
    }
    if (progress) progress.textContent = text || "";
  }

  function fmtTime(sec) {
    if (!isFinite(sec)) return "—:—";
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ":" + ("0" + s).slice(-2);
  }

  function stopVoiceBook() {
    if (voiceAudio && !voiceAudio.paused) voiceAudio.pause();
    voiceAudioN = 0;
    doc.querySelectorAll("[data-voice-audio]").forEach(function (button) {
      button.setAttribute("aria-pressed", "false");
      voiceAudioLabel(button, "");
      setVoiceProgress(button, "");
    });
  }

  function toggleVoiceBook(n, button) {
    if (speaking) stopSpeech(true);
    if (!enabled) setEnabled(true);
    if (voiceAudioN === Number(n) && voiceAudio) {
      if (!voiceAudio.paused) {
        voiceAudio.pause();
        voiceAudioLabel(button, "Продолжить");
        setVoiceProgress(button, "Пауза на " + fmtTime(voiceAudio.currentTime));
        button.setAttribute("aria-pressed", "false");
        return;
      }
      voiceAudio.volume = voiceLevel();
      voiceAudio.play();
      voiceAudioLabel(button, "Пауза");
      button.setAttribute("aria-pressed", "true");
      return;
    }
    stopVoiceBook();
    if (!voiceAudio) {
      voiceAudio = new window.Audio();
      voiceAudio.preload = "metadata";
      voiceAudio.addEventListener("ended", stopVoiceBook);
      voiceAudio.addEventListener("timeupdate", function () {
        if (!voiceAudioN) return;
        var btn = doc.querySelector('[data-voice-audio="' + voiceAudioN + '"]');
        if (btn && !voiceAudio.paused) setVoiceProgress(btn, fmtTime(voiceAudio.currentTime) + " / " + fmtTime(voiceAudio.duration));
      });
      voiceAudio.addEventListener("error", function () {
        var had = voiceAudioN;
        stopVoiceBook();
        if (had) effect("error");
      });
    }
    voiceAudioN = Number(n);
    voiceAudio.src = voiceFile(n);
    voiceAudio.volume = voiceLevel();
    var playPromise = voiceAudio.play();
    if (playPromise && playPromise.catch) playPromise.catch(function () { stopVoiceBook(); effect("error"); });
    button.setAttribute("aria-pressed", "true");
    voiceAudioLabel(button, "Пауза");
    effect("hint");
  }

  function speak(text, sourceButton) {
    /* Явное «Озвучить» — это согласие на звук: если он выключен, включаем.
       Дальше кнопка «Звук» остаётся общим рубильником для музыки и речи. */
    if (!enabled) setEnabled(true);
    if (!hasSpeech()) {
      effect("error");
      return;
    }
    var clean = cleanSpeech(text);
    if (!clean) return;
    stopSpeech(false);
    if (voiceMode !== "together") setDuck(0);
    if (!voice) voice = pickVoice();
    var parts = splitSpeech(clean);
    var token = speechToken;
    var index = 0;
    function cleanup() {
      speaking = false;
      markVoiceButtons(false);
      setDuck(1);
      if (sourceButton) sourceButton.classList.remove("is-speaking");
    }
    function next() {
      if (token !== speechToken) return; /* озвучку остановили — хвост молчит */
      if (index >= parts.length) { cleanup(); return; }
      var utterance = buildUtterance(parts[index++]);
      utterance.onstart = function () {
        if (!speaking) {
          speaking = true;
          markVoiceButtons(true, sourceButton);
          if (voiceMode === "together") {
            setDuck(VOICE_DUCK);
            if (enabled && fonEnabled && masterVolume > 0 && currentTrack && tracks[currentTrack]) {
              if (audio && audio.paused) play();
              if (ambEnabled && ambientLayer !== "none" && ambient && ambient.paused) playAmbient();
              applyVolumes();
            }
          } else {
            setDuck(0);
          }
          if (sourceButton) sourceButton.classList.add("is-speaking");
        }
      };
      utterance.onend = next;
      utterance.onerror = cleanup;
      window.speechSynthesis.speak(utterance);
    }
    next();
    effect("hint");
  }

  function chapterSpeech(n) {
    var site = window.SITE;
    if (!site || !site.chapters) return "";
    var chapter = site.chapters.find(function (item) { return item.n === Number(n); });
    if (!chapter || !chapter.text) return "";
    return "Глава " + chapter.n + ". " + chapter.title + ". " + chapter.text;
  }

  function itemSpeech(kind, id) {
    var site = window.SITE;
    if (!site) return "";
    var collection = null;
    if (kind === "character") collection = site.characters;
    else if (kind === "location") collection = site.locations;
    else if (kind === "corporation") collection = site.corporations;
    else if (kind === "implant") collection = site.implants;
    else if (kind === "weapon") collection = site.weapons;
    if (!collection) return "";
    var item = collection.find(function (entry) { return entry.id === id; });
    if (!item) return "";
    var parts = [item.name];
    if (item.role) parts.push(item.role);
    if (item.tier) parts.push(item.tier);
    if (item.sector) parts.push(item.sector);
    if (item.cls) parts.push(item.cls);
    if (item.summary) parts.push(item.summary);
    if (Array.isArray(item.bio)) parts.push(item.bio.join(" "));
    else if (item.bio) parts.push(item.bio);
    if (item.hazards) parts.push(item.hazards);
    if (item.quote) parts.push("Цитата. " + item.quote);
    return parts.join(". ");
  }

  function onDocumentClick(event) {
    var target = event.target.closest ? event.target.closest("button, a") : null;

    var voiceBook = event.target.closest ? event.target.closest("[data-voice-audio]") : null;
    if (voiceBook) {
      toggleVoiceBook(voiceBook.getAttribute("data-voice-audio"), voiceBook);
      return;
    }

    var voiceChapter = event.target.closest ? event.target.closest("[data-voice-chapter]") : null;
    if (voiceChapter) {
      if (speaking) stopSpeech(true);
      else { stopVoiceBook(); if (!speakReader(voiceChapter)) speak(chapterSpeech(voiceChapter.getAttribute("data-voice-chapter")), voiceChapter); }
      return;
    }

    var voiceDossier = event.target.closest ? event.target.closest("[data-voice-kind]") : null;
    if (voiceDossier) {
      if (speaking) stopSpeech(true);
      else { stopVoiceBook(); speak(itemSpeech(voiceDossier.getAttribute("data-voice-kind"), voiceDossier.getAttribute("data-voice-id")), voiceDossier); }
      return;
    }

    var test = event.target.closest ? event.target.closest("[data-sound-test]") : null;
    if (test) {
      var testKind = test.getAttribute("data-sound-test");
      if (testKind === "music") {
        if (!enabled) setEnabled(true);
        if (!fonEnabled) setFonEnabled(true);
        if (audio) {
          audio.volume = 0;
          try { audio.currentTime = 0; } catch (error) { /* метаданные ещё не готовы */ }
        }
        play();
        effect("toggle");
      } else if (testKind === "effect") {
        if (!enabled) setEnabled(true);
        effect("found");
      } else if (testKind === "voice") {
        speak("Соляной протокол. Город Кассий. Дождь по расписанию.");
      }
      return;
    }

    /* Метки карты и графа — SVG-группы, не кнопки: ловим до общей проверки. */
    var mapNode = event.target.closest ? event.target.closest("[data-map-id], [data-graph-id]") : null;
    if (mapNode) {
      effect("select");
      return;
    }

    if (!target) return;
    if (target.matches("[data-sound-toggle]")) return;
    /* Открытие и закрытие диалогов звучит в chrome.js — там видно и путь через Ctrl+K, Esc и подложку. */
    if (target.matches("[data-open-menu], [data-open-search], [data-close-menu], [data-close-search], [data-open-mixer], [data-close-mixer], [data-preset-night]")) return;
    /* Стенд сам озвучивает превью, эффекты и сцены — не дублируем кликом. */
    if (target.closest("[data-play], [data-fx], [data-fx-run]")) return;
    if (target.closest("[data-scene]")) {
      effect("select");
      return;
    }
    /* Пластина: затвор на открытии, короткий вуш на листании. */
    if (target.closest("[data-lb-prev], [data-lb-next]")) {
      effect("whooshCine", { gainScale: 0.55 });
      return;
    }
    if (target.closest("[data-close-lightbox]")) {
      effect("close");
      return;
    }
    if (target.closest("[data-lightbox]")) {
      effect(target.closest("[data-lightbox]").classList.contains("cover-plate") ? "shutterLong" : "shutter");
      return;
    }
    if (target.closest(".scroll-top-btn")) {
      effect("windSwoosh");
      return;
    }
    if (target.closest(".layer-toggle")) {
      effect("glitch");
      return;
    }
    /* У карты свои краски: дно звучит пузырём, служебный слой — глитчем. */
    var mapFilter = target.closest("[data-map-filter]");
    if (mapFilter) {
      var mapGroup = mapFilter.getAttribute("data-map-filter");
      effect(mapGroup === "bottom" ? "bubble" : mapGroup === "layer" ? "buzz" : "select");
      return;
    }
    if (target.closest("[data-map-jump]")) {
      effect("affirm");
      return;
    }
    if (target.closest(".support-btn")) {
      effect("splash");
      return;
    }
    /* Фильтры, вкладки, метки карты и графа — мягкий выбор вместо щелчка. */
    if (target.closest("[data-graph-filter], [data-map-id], [data-graph-id]")) {
      effect("select");
      return;
    }
    if (target.closest("[data-group], [data-search-filter]")) {
      effect("select");
      return;
    }
    if (target.closest("[data-filter]")) {
      effect("toggle");
      return;
    }
    if (target.closest("[data-filter-toggle], [data-sort]")) {
      effect("toggle");
      return;
    }
    if (target.matches("button")) {
      effect("click");
      return;
    }
    if (target.matches("a")) {
      var href = target.getAttribute("href") || "";
      if (href && href.charAt(0) !== "#") {
        if (target.closest("[data-random-chapter]")) {
          effect("whoosh");
          return;
        }
        effect("page");
      } else effect("click");
    }
  }

  function init() {
    button = doc.querySelector("[data-sound-toggle]");
    currentTrack = trackForPage(pageName());
    ambientLayer = layerForPage(pageName());
    enabled = readEnabled();
    masterVolume = readVolume();
    ambEnabled = readAmbEnabled();
    fonEnabled = readFonEnabled();
    ambGain = readAmbGain();
    musicBus = readBusGain(MUSIC_GAIN_KEY);
    fxScale = readBusGain(FX_GAIN_KEY);
    voiceMode = readVoiceMode();
    voicePref = readVoicePref();
    voiceRate = readVoiceRate();
    updateButton();

    audio = doc.createElement("audio");
    audio.preload = "none";
    audio.loop = true;
    audio.volume = 0;
    audio.setAttribute("aria-hidden", "true");
    if (enabled && currentTrack && tracks[currentTrack]) audio.src = tracks[currentTrack];
    doc.body.appendChild(audio);

    /* Двойник для кроссфейда: пустой, слушатели те же — активным
       становится через swapMusic, все вызовы идут по указателю audio. */
    audioTwin = doc.createElement("audio");
    audioTwin.preload = "none";
    audioTwin.loop = true;
    audioTwin.volume = 0;
    audioTwin.setAttribute("aria-hidden", "true");
    doc.body.appendChild(audioTwin);

    ambient = doc.createElement("audio");
    ambient.preload = "none";
    ambient.loop = true;
    ambient.volume = 0;
    ambient.setAttribute("aria-hidden", "true");
    if (enabled && ambientLayer !== "none") {
      ambientSrc = tracks[ambientLayer];
      ambient.src = ambientSrc;
    }
    doc.body.appendChild(ambient);

    [audio, audioTwin].forEach(function (el) {
      el.addEventListener("timeupdate", onTimeUpdate);
      /* Ошибка одного трека (сбой сети, битая сцена) не должна хоронить
         кнопку «Звук» до перезагрузки: остальные треки и эффекты живут. */
      el.addEventListener("error", function () {
        if (el !== audio) return; /* ошибка уходящего элемента не тревожит */
        if (!currentTrack || !tracks[currentTrack] || !button) return;
        button.classList.add("is-blocked");
        button.title = "Тема недоступна — выберите другую сцену или страницу";
      });
    });
    doc.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", saveState);
    window.addEventListener("beforeunload", saveState);
    doc.addEventListener("click", onDocumentClick);
    doc.addEventListener("input", function (event) {
      var target = event.target;
      if (!target.closest) return;
      if (target.closest("[data-volume]")) {
        setVolume(Number(target.value) / 100);
      } else if (target.closest("[data-music-gain]")) {
        setMusicGain(Number(target.value) / 100);
      } else if (target.closest("[data-fx-gain]")) {
        setFxGain(Number(target.value) / 100);
      } else if (target.closest("[data-amb-gain]")) {
        setAmbGain(Number(target.value) / 100);
      } else if (target.closest("[data-voice-rate]")) {
        setVoiceRate(Number(target.value) / 100);
      }
    });
    doc.addEventListener("change", function (event) {
      var target = event.target;
      if (target.closest && target.closest("[data-voice-mode]")) {
        setVoiceMode(target.value);
        return;
      }
      if (target.closest && target.closest("[data-voice-pick]")) {
        setVoicePref(target.value);
        return;
      }
      var input = target.closest ? target.closest("[data-volume]") : null;
      if (input) effect("click");
    });

    var main = doc.getElementById("main");
    if (main && window.MutationObserver) {
      new MutationObserver(function () { syncAllControls(); }).observe(main, { childList: true, subtree: true });
    }

    if (hasSpeech()) {
      voice = pickVoice();
      window.speechSynthesis.onvoiceschanged = function () {
        voice = pickVoice();
        syncVoiceControls();
      };
    }
    syncVoiceControls();

    if (button) {
      button.addEventListener("click", function () {
        if (enabled) effect("toggle");
        setEnabled(!enabled);
        if (enabled) {
          /* «Звук» включает всё: если фон был выключен тумблером — вернуть. */
          if (!fonEnabled) setFonEnabled(true);
          effect("boot");
        }
      });
    }

    if (window.navigator && "mediaSession" in window.navigator) {
      try {
        window.navigator.mediaSession.setActionHandler("play", function () {
          if (!enabled) setEnabled(true);
          else play();
        });
        window.navigator.mediaSession.setActionHandler("pause", function () { setEnabled(false); });
      } catch (error) { /* обработчик не поддержан — молча */ }
    }

    restorePosition();
    syncVolumeControls();
    if (enabled) play();
  }

  window.SolSound = {
    toggle: function () { setEnabled(!enabled); },
    setEnabled: setEnabled,
    setTrack: setTrack,
    preloadTrack: preloadTrack,
    setLayer: setLayer,
    stopTrack: stopTrack,
    setAmbEnabled: setAmbEnabled,
    setFonEnabled: setFonEnabled,
    setAmbGain: setAmbGain,
    setMusicGain: setMusicGain,
    setFxGain: setFxGain,
    setVoiceMode: setVoiceMode,
    setVoicePref: setVoicePref,
    setVoiceRate: setVoiceRate,
    syncMixer: syncMixerControls,
    syncAll: syncAllControls,
    previewPlay: previewPlay,
    previewStop: function () { previewStop(true); },
    effect: effect,
    speak: speak,
    stopVoice: function () { stopSpeech(true); },
    initVoiceButton: function (button) {
      if (!button || !button.getAttribute) return;
      var n = button.getAttribute("data-voice-audio");
      probeVoice(n).then(function (ok) {
        if (ok) button.removeAttribute("hidden");
        else button.setAttribute("hidden", "hidden");
      });
    },
    isSpeaking: function () { return speaking; },
    getVolume: function () { return masterVolume; },
    setVolume: setVolume,
    syncVolume: syncVolumeControls,
    getState: function () {
      return {
        enabled: enabled,
        fonEnabled: fonEnabled,
        track: currentTrack,
        layer: ambientLayer,
        ambEnabled: ambEnabled,
        ambGain: ambGain,
        musicGain: musicBus,
        fxGain: fxScale,
        layerVolume: layerLevel(),
        src: audio ? audio.src : "",
        paused: audio ? audio.paused : true,
        volume: audio ? audio.volume : 0,
        masterVolume: masterVolume,
        musicVolume: musicLevel(),
        effectVolume: effectLevel(),
        voiceVolume: voiceLevel(),
        speaking: speaking,
        voice: voice ? voice.name : "",
        voiceMode: voiceMode,
        voicePref: voicePref,
        voiceRate: voiceRate
      };
    }
  };

  /* Скрипты подключены в конце body: header уже собран, body есть —
     инициализируемся сразу, чтобы стенд и шапка читали живое состояние,
     а не декларативные дефолты до DOMContentLoaded. */
  init();
})();
