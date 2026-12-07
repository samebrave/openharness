#!/bin/sh
# Görev 5 — headless: tek komut görev alır → çalışır → sonucu, maliyeti, turu JSON döker.
# Kullanım: lab-harness/headless.sh "görev metni"
# Çıkış: 0 = done, 1 = fren/limit ya da çökme. CI'da kullanılır (bkz. .github/workflows/ci.yml).
set -eu
GOREV="$1"
cd "$(git rev-parse --show-toplevel)"

CIZGI=$(loopkit/node_modules/.bin/tsx --env-file-if-exists=loopkit/.env loopkit/src/cli.ts "$GOREV" 2>&1) || true
SON_SATIR=$(printf '%s' "$CIZGI" | tail -1)

# Son satır biçimi: [runid] tur=N maliyet=$X durdu="done|..." log=logs/Y.jsonl
RUNID=$(printf '%s' "$SON_SATIR" | sed -n 's/^\[\([a-f0-9]*\)\].*/\1/p')
TUR=$(printf '%s' "$SON_SATIR" | sed -n 's/.*tur=\([0-9]*\).*/\1/p')
MALIYET=$(printf '%s' "$SON_SATIR" | sed -n 's/.*maliyet=\([^ ]*\).*/\1/p')
DURDU=$(printf '%s' "$SON_SATIR" | sed -n 's/.*durdu="\([^"]*\)".*/\1/p')
LOG=$(printf '%s' "$SON_SATIR" | sed -n 's/.*log=\([^ ]*\).*/\1/p')

printf '{"runId":"%s","tur":%s,"maliyet":"%s","durdu":"%s","log":"%s"}\n' \
  "$RUNID" "${TUR:-0}" "${MALIYET:-?}" "${DURDU:-bilinmiyor}" "$LOG"

[ "$DURDU" = "done" ]
