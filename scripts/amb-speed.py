#!/usr/bin/env python3
"""Откат amb/ на существующие звуки пака: машины и дроны вплетаются вторым слоем
из packs/ (machines, drone, hum-low), новые файлы не качаются — Wikimedia 429.
Правки: audio.js (треки), app.js (проводка глав, сцены, тексты, теги)."""

import sys

def patch(path, pairs):
    s = open(path, encoding="utf-8").read()
    for old, new in pairs:
        if old not in s:
            print("MISS in", path, ":", old[:70])
            sys.exit(1)
        s = s.replace(old, new)
    open(path, "w", encoding="utf-8").write(s)
    print("ok", path)

AUDIO = "/home/z/my-project/DaroSite/assets/js/audio.js"
APP = "/home/z/my-project/DaroSite/assets/js/app.js"

patch(AUDIO, [
    ('    "siren-far": "assets/audio/packs/siren-far.mp3",\n'
     '    "drone-deep": "assets/audio/amb/drone-deep.mp3",\n'
     '    "drone-air": "assets/audio/amb/drone-air.mp3",\n'
     '    "machine-life": "assets/audio/amb/machine-life.mp3"\n',
     '    "siren-far": "assets/audio/packs/siren-far.mp3"\n'),
])

patch(APP, [
    ('      if (chapter.part === 2) window.SolSound.setTrack("machines", "machine-life");\n'
     '      else if (chapter.part === 3) window.SolSound.setTrack("rain-heavy", "drone-deep");',
     '      if (chapter.part === 2) window.SolSound.setTrack("machines", "hum-low");\n'
     '      else if (chapter.part === 3) window.SolSound.setTrack("rain-heavy", "drone");'),
    ('  var soundScenes = [\n'
     '    { key: "p1", track: "rain-heavy", layer: "none", label: "Часть 1 — дождь" },\n'
     '    { key: "p2", track: "machines", layer: "machine-life", label: "Часть 2 — машины и цех" },\n'
     '    { key: "p3", track: "rain-heavy", layer: "drone-deep", label: "Часть 3 — дождь и дрон" },\n'
     '    { key: "p3old", track: "rain-heavy", layer: "drone", label: "Часть 3 — пропеллерный дрон" },\n'
     '    { key: "dossier", track: "city-night", layer: "siren-far", label: "Досье — город и сирена" },\n'
     '    { key: "city", track: "city-night", layer: "machine-life", label: "Мир — город и цех" },\n'
     '    { key: "sea", track: "sea", layer: "none", label: "Поддержка — море" }\n'
     '  ];',
     '  var soundScenes = [\n'
     '    { key: "p1", track: "rain-heavy", layer: "none", label: "Часть 1 — дождь" },\n'
     '    { key: "p2", track: "machines", layer: "hum-low", label: "Часть 2 — машины и гул" },\n'
     '    { key: "p3", track: "rain-heavy", layer: "drone", label: "Часть 3 — дождь и дрон" },\n'
     '    { key: "dossier", track: "city-night", layer: "siren-far", label: "Досье — город и сирена" },\n'
     '    { key: "city", track: "city-night", layer: "none", label: "Мир — ночной город" },\n'
     '    { key: "sea", track: "sea", layer: "none", label: "Поддержка — море" }\n'
     '  ];'),
    ('у части 3 глубокий дрон идёт поверх дождя, у части 2 цех под машинами, у досье дальняя сирена поверх ночного города. Пропеллерный дрон из первого пака остался как вариант части 3.',
     'у части 3 дрон идёт поверх дождя, у части 2 гул под машинами, у досье дальняя сирена поверх ночного города.'),
    ('Второй слой — тихий звук поверх базы: цех под машинами, дрон под дождём, сирена в досье.',
     'Второй слой — тихий звук поверх базы: гул под машинами, дрон под дождём, сирена в досье.'),
    ('["10 файлов пака", "амбиенты amb/", "5 старых треков", "свободные лицензии"]',
     '["10 файлов пака", "5 старых треков", "свободные лицензии", "без внешних запросов"]'),
])

print("ALL-PATCHED")
