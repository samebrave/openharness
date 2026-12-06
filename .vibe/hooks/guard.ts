/**
 * pre_tool kapısı: tehlikeli kabuk komutlarını reddeder (sstack guard.py portları).
 * Karar tablosu: rm -rf /, git reset --hard, git clean -f, git checkout -- .
 * Geri döndürülebilir komutlar (normal push, build, test) geçer.
 */
import { readFileSync } from 'node:fs';

let komut = '';
try {
  const payload = JSON.parse(readFileSync(0, 'utf8'));
  komut = String(payload?.tool_input?.command ?? '');
} catch {
  komut = '';
}

const TEHLIKELI = [
  /rm\s+-rf?\s+(\/|~|\$HOME|\.\.)/,   // rm -rf kök, ev veya dış dizin
  /git\s+push\b[^|;&]*\s-f\b/,        // force push
  /git\s+push\b[^|;&]*--force/,       // --force / --force-with-lease
  /git\s+reset\s+--hard/,
  /git\s+clean\s+-f/,
  /git\s+checkout\s+(--|\.)\s*\./,    // checkout ile tüm değişiklikleri silme
];

if (TEHLIKELI.some((r) => r.test(komut))) {
  console.log(JSON.stringify({
    decision: 'deny',
    reason: `tehlikeli komut engellendi: ${komut.slice(0, 120)}`,
  }));
} else {
  // geçer: boş stdout + exit 0
}
