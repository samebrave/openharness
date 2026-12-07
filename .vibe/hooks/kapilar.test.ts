/** ağsız kapı testleri: hook süreçleri stdin payload ile gerçekten koşulur. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function hookKos(hookDosyasi: string, payload: unknown): string {
  const yol = path.join(path.dirname(fileURLToPath(import.meta.url)), hookDosyasi);
  try {
    return execFileSync('node', [yol], {
      input: JSON.stringify(payload),
      encoding: 'utf8',
      timeout: 15_000,
    });
  } catch (hata) {
    return String((hata as { stdout?: string }).stdout ?? '');
  }
}

test('tehlikeli komut kapısı: rm -rf kök/ev/dış dizin reddedilir', () => {
  for (const komut of ['rm -rf /', 'rm -rf ~', 'rm -rf $HOME/proje', 'rm -r ../../']) {
    const cikti = hookKos('guard.ts', { tool_input: { command: komut } });
    assert.match(cikti, /"decision":\s*"deny"/, `${komut} reddedilmeli`);
  }
});

test('tehlikeli komut kapısı: force push, reset --hard, clean -f reddedilir', () => {
  for (const komut of [
    'git push -f origin main',
    'git push --force origin main',
    'git reset --hard HEAD~1',
    'git clean -fd',
  ]) {
    const cikti = hookKos('guard.ts', { tool_input: { command: komut } });
    assert.match(cikti, /"decision":\s*"deny"/, `${komut} reddedilmeli`);
  }
});

test('tehlikeli komut kapısı: zararsız komut boş geçer (deny yok)', () => {
  for (const komut of ['git status', 'npm test', 'git push origin main', 'ls -la src']) {
    const cikti = hookKos('guard.ts', { tool_input: { command: komut } });
    assert.equal(cikti.trim(), '', `${komut} geçmeli`);
  }
});

test('kapı bozuk payload\'da çökmez, geçer', () => {
  const cikti = hookKos('guard.ts', { beklenmeyen: 'şema' });
  assert.equal(cikti.trim(), '');
});

test('.env yazma kapısı: .env ailesi reddedilir', () => {
  for (const yol of ['.env', 'loopkit/.env', 'loopkit/.env.local', 'conf/.env.production']) {
    const cikti = hookKos('env-kapisi.ts', { tool_input: { file_path: yol } });
    assert.match(cikti, /"decision":\s*"deny"/, `${yol} reddedilmeli`);
  }
});

test('.env yazma kapısı: normal dosyalar geçer', () => {
  for (const yol of ['src/main.ts', 'notes.md', 'loopkit/src/env.ts', 'envelope.txt']) {
    const cikti = hookKos('env-kapisi.ts', { tool_input: { file_path: yol } });
    assert.equal(cikti.trim(), '', `${yol} geçmeli`);
  }
});
