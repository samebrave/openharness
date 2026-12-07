/** ağsız grader testleri: altı kontrol tipinin tamamı, geçici dizinle. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { runGrader } from './graders.ts';

const kok = mkdtempSync(`${tmpdir()}/evalset-grader-`);
const giris = { answer: '', citations: [], cwd: kok };

test('containsAll: tüm kelimeler varsa geçer', async () => {
  const r = await runGrader(
    { type: 'containsAll', any: ['tool', 'resource'] },
    { ...giris, answer: 'Tool çalıştırır, Resource okur.' },
  );
  assert.equal(r.pass, true);
  assert.equal(r.needsJudge, false);
});

test('containsAll: büyük/küçük harf duyarsız', async () => {
  const r = await runGrader(
    { type: 'containsAll', any: ['MERHABA'] },
    { ...giris, answer: 'merhaba dünya' },
  );
  assert.equal(r.pass, true);
});

test('containsAll: eksik kelime kırar ve eksikleri listeler', async () => {
  const r = await runGrader(
    { type: 'containsAll', any: ['tool', 'resource', 'kayıp-kelime'] },
    { ...giris, answer: 'tool ve resource var' },
  );
  assert.equal(r.pass, false);
  assert.match(r.detail, /kayıp-kelime/);
});

test('fileExists: var olan dosya geçer, olmayan kırar', async () => {
  writeFileSync(path.join(kok, 'var.md'), 'içerik');
  const gecen = await runGrader({ type: 'fileExists', path: 'var.md' }, giris);
  const kiran = await runGrader({ type: 'fileExists', path: 'yok.md' }, giris);
  assert.equal(gecen.pass, true);
  assert.equal(kiran.pass, false);
  assert.match(kiran.detail, /dosya yok/);
});

test('fileContains: eşleşme geçer, içerik yoksa kırar, dosya yoksa ayrı mesaj', async () => {
  writeFileSync(path.join(kok, 'not.md'), 'merhaba dünya');
  const gecen = await runGrader(
    { type: 'fileContains', path: 'not.md', any: ['DÜNYA', 'başka'] },
    giris,
  );
  const icerikYok = await runGrader(
    { type: 'fileContains', path: 'not.md', any: ['yok-böyle-bir'] },
    giris,
  );
  const dosyaYok = await runGrader(
    { type: 'fileContains', path: 'yok.md', any: ['x'] },
    giris,
  );
  assert.equal(gecen.pass, true);
  assert.equal(icerikYok.pass, false);
  assert.match(icerikYok.detail, /beklenen içerik yok/);
  assert.equal(dosyaYok.pass, false);
  assert.match(dosyaYok.detail, /dosya yok/);
});

test('jsonValid: geçerli JSON geçer, bozuk kırar', async () => {
  writeFileSync(path.join(kok, 'iyi.json'), '{"ok": true}');
  writeFileSync(path.join(kok, 'kotu.json'), '{ bozuk');
  const iyi = await runGrader({ type: 'jsonValid', path: 'iyi.json' }, giris);
  const kotu = await runGrader({ type: 'jsonValid', path: 'kotu.json' }, giris);
  assert.equal(iyi.pass, true);
  assert.equal(kotu.pass, false);
  assert.match(kotu.detail, /geçersiz/);
});

test('citationsMin: etiket sayısı eşiğe göre karar verir', async () => {
  const etiketli = { ...giris, citations: ['a > b > c', 'd > e > f'] };
  const gecen = await runGrader({ type: 'citationsMin', min: 2 }, etiketli);
  const kiran = await runGrader({ type: 'citationsMin', min: 3 }, etiketli);
  assert.equal(gecen.pass, true);
  assert.equal(kiran.pass, false);
});

test('judge: karar vermez, needsJudge işaretler', async () => {
  const r = await runGrader({ type: 'judge' }, giris);
  assert.equal(r.needsJudge, true);
  assert.equal(r.pass, false);
});
