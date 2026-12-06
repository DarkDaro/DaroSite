#!/usr/bin/env python3
"""Разделение правок на два атомарных коммита.
Чанк 1 (amb-слой): audio.js + app.js без следов машинки и тиков, плюс amb/.
Чанк 2 (машинка): финальные audio.js/app.js + main.css.
Бэкапы финальных файлов — в /tmp/amb-src/final-backup/.
"""
import os, shutil, subprocess, sys

REPO = "/home/z/my-project/DaroSite"
BACKUP = "/tmp/amb-src/final-backup"
FILES = ["assets/js/audio.js", "assets/js/app.js", "assets/css/main.css"]

def run(cmd, **kw):
    r = subprocess.run(cmd, cwd=REPO, shell=True, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        print("FAIL:", cmd, "\n", r.stdout, r.stderr)
        sys.exit(1)
    return r.stdout

def backup():
    os.makedirs(BACKUP, exist_ok=True)
    for f in FILES:
        shutil.copy2(os.path.join(REPO, f), os.path.join(BACKUP, os.path.basename(f)))
    print("backup ok")

def make_chunk1_versions():
    # audio.js: убрать тик (сэмпл, коэффициент, fallback-тон)
    p = os.path.join(REPO, "assets/js/audio.js")
    s = open(p, encoding="utf-8").read()
    s = s.replace('    page: "keys.mp3",\n    tick: "ui-click.mp3"\n', '    page: "keys.mp3"\n')
    s = s.replace("page: 1.8, tick: 0.7", "page: 1.8")
    s = s.replace('    if (name === "tick") {\n      tone(1350, 0.025, { type: "square", gain: 0.02, end: 1100 });\n    } else if (name === "click") {',
                  '    if (name === "click") {')
    open(p, "w", encoding="utf-8").write(s)

    # app.js: убрать блок машинки, разметку, вызов и строку тика в эффектах
    p = os.path.join(REPO, "assets/js/app.js")
    s = open(p, encoding="utf-8").read()
    start = s.index("  /* Машинка на главной")
    end = s.index("  function renderHome() {")
    s = s[:start] + s[end:]

    mstart = s.index("            '<div class=\"machine\" data-machine")
    mend = s.index('\n          "</div>" +', mstart)  # перевод строки + ровно 10 пробелов = закрытие cover-text, не машинки
    s = s[:mstart] + s[mend + 1:]  # +1: съедаем сам перевод строки, оставляем строку с </div> cover-text

    s = s.replace("    initMachine();\n\n", "")
    s = s.replace('    ["tick", "Тик машинки на главной"],\n', "")
    open(p, "w", encoding="utf-8").write(s)
    print("chunk1 versions ok")

def restore_final():
    for f in FILES:
        shutil.copy2(os.path.join(BACKUP, os.path.basename(f)), os.path.join(REPO, f))
    print("final restored")

def main():
    mode = sys.argv[1]
    if mode == "backup":
        backup()
    elif mode == "chunk1":
        make_chunk1_versions()
    elif mode == "restore":
        restore_final()
    else:
        sys.exit("usage: split-commit.py backup|chunk1|restore")

main()
