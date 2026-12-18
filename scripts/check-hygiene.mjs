#!/usr/bin/env node
/* check-hygiene.mjs — следы недоделки и личные пути в файлах репозитория.
   Без зависимостей. Коды выхода: 0 — чисто, 1 — есть находки. */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = path.resolve(process.argv[2] || ".");
const SKIP_DIRS = new Set([
  ".git", "node_modules", "out", "docs", "archive", "anti-slop",
  "exports", "vendor", "rules"
]);
const SKIP_FILES = new Set([
  "AGENTS.md", "PROJECT-META.md", "SESSIONS.md", "BACKLOG.md",
  "TECH-DEBT.md", "LESSONS.md",
  "scripts/check-slop.py", "scripts/check-hygiene.mjs",
  "tools/clean-chars.mjs"
]);
const EXT = new Set([
  ".html", ".htm", ".js", ".mjs", ".css", ".json", ".xml",
  ".yml", ".yaml", ".md", ".txt", ".py", ".sh"
]);

const CHECKS = [
  {
    label: "плейсхолдер",
    re: /【[^】]*】|\bTODO\b|\bFIXME\b|\bXXX\b|[Ll]orem [Ii]psum|\?{3,}/
  },
  {
    label: "личный путь",
    re: /C:\\+(?:Users|Site|VibeGallery)\b|C:\/+(?:Users|Site|VibeGallery)\b/i
  }
];

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT, full).split(path.sep).join("/");
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full, out);
    } else if (entry.isFile()) {
      if (!EXT.has(path.extname(entry.name).toLowerCase())) continue;
      if (SKIP_FILES.has(rel)) continue;
      out.push({ full, rel });
    }
  }
}

const files = [];
walk(ROOT, files);
const findings = [];

for (const file of files) {
  const text = fs.readFileSync(file.full, "utf8");
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    for (const check of CHECKS) {
      const m = lines[i].match(check.re);
      if (m) findings.push(`${file.rel}:${i + 1} — ${check.label}: «${m[0]}»`);
    }
  }
}

for (const line of findings) console.log("ОШИБКА: " + line);
if (findings.length) {
  console.log(`\ncheck-hygiene: находок ${findings.length} в ${files.length} файлах.`);
  process.exit(1);
}
console.log(`check-hygiene: OK — файлов ${files.length}, находок 0.`);
