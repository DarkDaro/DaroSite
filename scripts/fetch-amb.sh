#!/bin/bash
# Докачка амбиентов для assets/audio/amb/ с Wikimedia Commons (upload.wikimedia.org троттлит: 429).
# Тянем по одному, с паузами, до валидного файла (проверка магических байт).
set -u
OUT=/tmp/amb-src
UA="DaroSiteArchive/1.0 (offline artbook archive; contact via github.com/DarkDaro)"
mkdir -p "$OUT"

fetch() { # $1=file $2=url $3=magic
  local f="$OUT/$1"
  for i in 1 2 3 4 5 6; do
    if [ -f "$f" ] && head -c 4 "$f" | grep -q "$3"; then
      echo "OK(earlier) $1 $(stat -c%s "$f")"; return 0
    fi
    sleep 75
    curl -sS -m 240 -A "$UA" -o "$f" "$2" || { echo "net-fail $1 (try $i)"; continue; }
    if head -c 4 "$f" | grep -q "$3"; then
      echo "OK $1 $(stat -c%s "$f") (try $i)"; return 0
    fi
    echo "bad-content $1 (try $i): $(head -c 120 "$f" | tr -d '\n')"
  done
  echo "FAIL $1"; return 1
}

fetch machine-life.ogg "https://upload.wikimedia.org/wikipedia/commons/2/2f/327-_Elementary_Machine_Life.ogg" "OggS"
fetch drone-gravity.wav "https://upload.wikimedia.org/wikipedia/commons/c/c6/Drone_%28Gravity_Sound%29.wav" "RIFF"
fetch drone-luode.mp3 "https://upload.wikimedia.org/wikipedia/commons/a/a2/Drone_%28Antti_Luode%29.mp3" "ID3"
echo DONE
