# RESEARCH-AUDIO — результат исследования источников звука

Итог аудита 2026-12-07: просмотрено 96 кандидатов (5 источников, 12
категорий Mixkit + карточки OpenGameArt), выбрано 25 эффектов + 2 темы.
Все выбранные файлы уже лежат в `assets/audio/packs/`, перекодированы
и выровнены; таблица соответствия «файл → название на источнике» —
`assets/audio/packs/CREDITS.md`. Этот файл — карта «что откуда и как
скачать», чтобы докачку мог подхватить любой агент.

## Где качать (проверено пробами с таймаутом 7-12 с)

| Источник | Статус | Как скачать | Лицензия |
| --- | --- | --- | --- |
| mixkit.co | работает, mp3 мгновенно | страница эффекта → прямая ссылка вида `https://assets.mixkit.co/active_storage/sfx/NNNN/NNNN-preview.mp3` (со страницы карточки) | Mixkit Sound Effects Free License |
| opengameart.org | работает, карточки и файлы | карточка → поле «Attachments» → file URL | у выбранных тем CC0 1.0 |
| archive.org | не работает | отдаёт 0 байт из песочницы | — |
| storage.googleapis.com | не работает | 404 на ключ | — |
| cdn.pixabay.com | не работает | 403 | — |
| freesound.org | не работает для поиска | превью-CDN отдаёт, но поиск — JS-шелл без ID | — |
| upload.wikimedia.org | троттлится жёстко | 429 не отпускает после 6 попыток; качать только офлайн-скриптом с окнами по часам | — |

## Что выбрано: 25 эффектов (Mixkit, свободная лицензия)

Группы стенда: интерфейс (12), слой 2 и помехи (4), пластины и переходы
(5), сигналы (8), вода и погода (3) — см. `soundFxGroups` в app.js.
Соответствие «имя в паке → название на Mixkit» — таблица «Партия
2026-12-07: эффекты (Mixkit)» в CREDITS.md. Названия для поиска на
mixkit.co: Software interface start / option select / back / remove,
Page forward single chime, Interface hint notification, Glitch static,
Electric buzz glitch, Glitch roar, Broken radio frequency signal,
Camera shutter click / long shutter, Fast whoosh transition, Cinematic
whoosh fast transition, Short wind swoosh, Classic alarm, Digital clock
digital alarm buzzer, Cybernetic technology affirmation, Sci-Fi reject
notification, Sci Fi confirmation, Crystal chime, Single key type,
Water splash / bubble, Thunder rumble during a storm.

## Темы (OpenGameArt, обе CC0 1.0)

- `weave.mp3` — «Scifi City - Ambient Loop» (busy_cyberworld.mp3),
  автор TinyWorlds — граф Полотна.
- `station.mp3` — «underwater or space engine rumble» (deep_rumble.mp3),
  автор gmason — страница 404.

Поиск по сайту OpenGameArt: «Scifi City Ambient Loop» и «underwater or
space engine rumble»; в карточке брать attachment mp3 и прогонять ту же
обработку.

## Обработка (единый рецепт, tools/music.mjs-пайплайн)

ffmpeg: loudnorm до -16 LUFS (темы -18), mp3 44.1 кГц 112 кбит/с
(темы 128), моно/стерео как в оригинале; гром 14 с с фейдом; у тем
трим 80 с и короткие фейды на стыке лупа. Проверять магические байты
(`OggS`/`RIFF`/`ID3`), не код curl — ловушка HTML-страницы ошибки с
кодом 200.

## Куда встроено

- Маршруты «страница → тема → слой» — секция 06 аудио-стенда
  (sounds.html), `soundRoutes` в app.js.
- Привязки: слой 2 — glitch, пластина лайтбокса — shutter, случайная
  глава — whoosh, включение звука — boot; фолбэк — синтез WebAudio
  в audio.js при недоступном файле.
- Базовая партия из 10 файлов Commons (rain-heavy, city-night, sea,
  drone, hum-low, siren-far и др.) — таблица в CREDITS.md, ссылки на
  страницы файлов Commons в журнале SESSIONS.md, сессия 2026-12-03.
