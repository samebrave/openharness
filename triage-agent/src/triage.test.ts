/** ağsız testler: yazma kapısı, hafıza dedupe, hipotez doğrulama, bütçe. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { raporYaz } from './gate.ts';
import { hashEt, yeniKayitlar, yukle, kaydet, isle } from './memory.ts';
import { dogrula } from './verify.ts';
import { Butce } from './budget.ts';

test('yazma kapısı: reports/rapor.md dışı yol reddedilir', () => {
  assert.throws(() => raporYaz('reports/baska.md', 'x'), /yalnız reports\/rapor\.md/);
  assert.throws(() => raporYaz('../vault-notu.md', 'x'), /yalnız reports\/rapor\.md/);
});

test('yazma kapısı: rapor yolu yazar', () => {
  const kok = mkdtempSync(`${tmpdir()}/triage-test-`);
  const yol = raporYaz('reports/rapor.md', 'test', kok);
  assert.match(yol, /reports\/rapor\.md$/);
});

test('hafıza: aynı içerik ikinci koşumda yeni sayılmaz', () => {
  const tmp = mkdtempSync(`${tmpdir()}/triage-mem-`);
  const yol = `${tmp}/memory.json`;
  const hafiza = yukle(yol);
  const adaylar = [{ yol: 'a.md', icerik: 'içerik 1' }, { yol: 'b.md', icerik: 'içerik 2' }];
  const birinci = yeniKayitlar(hafiza, adaylar);
  assert.equal(birinci.yeni.length, 2);
  birinci.yeni.forEach((n) => hafiza.kayitlar[n.hash] = { hash: n.hash, ilkGorulme: '', karara: [] });
  const ikinci = yeniKayitlar(hafiza, adaylar);
  assert.equal(ikinci.yeni.length, 0);
});

test('verify: uydurma dosya adı reddedilir', () => {
  const d = dogrula('/var/boş-yol', { dosya: 'olmayan/not.md', bolumIspiti: 'x', bulgu: 'y' });
  assert.equal(d.gecerli, false);
  assert.match(d.neden, /dosya yok/);
});

test('verify: gerçek bölüm ispatı geçer, yanlış ispat reddedilir', () => {
  const kok = mkdtempSync(`${tmpdir()}/triage-verify-`);
  writeFileSync(`${kok}/not.md`, '## Kaynaklar\n- link 1\n');
  const gecerli = dogrula(kok, { dosya: 'not.md', bolumIspiti: 'kaynaklar', bulgu: 'y' });
  const gecersiz = dogrula(kok, { dosya: 'not.md', bolumIspiti: 'olmayan bölüm', bulgu: 'y' });
  assert.equal(gecerli.gecerli, true);
  assert.equal(gecersiz.gecerli, false);
});

test('bütçe: üst sınır aşılınca dur', () => {
  const b = new Butce(0.001, 0.03, 0.13);
  assert.equal(b.harca(1000, 1000), true);   // $0.00016
  assert.equal(b.harca(10000, 10000), false); // +$0.0016 → sınırı aştı
  assert.ok(b.harcananUsd > 0);
});

test('bütçe: fiyat verilmemişse estimateUsd yedeği çalışır', () => {
  const b = new Butce(1_000_000); // pratikte aşılmaz üst sınır
  assert.equal(b.harca(1000, 1000), true);
  assert.ok(b.harcananUsd >= 0);
  assert.ok(b.kalanUsd <= 1_000_000);
});

test('hash: aynı içerik aynı hash\'i, farklı içerik farklı hash\'i üretir', () => {
  assert.equal(hashEt('aynı içerik'), hashEt('aynı içerik'));
  assert.notEqual(hashEt('aynı içerik'), hashEt('aynı içerik 2'));
});

test('hafıza: kaydet/yükle turu kayıtları eksiksiz geri getirir', () => {
  const tmp = mkdtempSync(`${tmpdir()}/triage-tur-`);
  const yol = `${tmp}/alt-dizin/memory.json`;
  const hafiza = yukle(yol); // dosya yok: boş başlangıç
  const { yeni } = yeniKayitlar(hafiza, [{ yol: 'not.md', icerik: 'gövde' }]);
  isle(hafiza, yeni[0].hash, ['bulgu-1']);
  kaydet(yol, hafiza);

  const geri = yukle(yol);
  assert.equal(geri.toplamCalistirma, 0);
  assert.equal(geri.kayitlar[yeni[0].hash].karara[0], 'bulgu-1');
  // kaydedilen hafızayla ikinci koşum: aynı içerik artık yeni değil
  const ikinci = yeniKayitlar(geri, [{ yol: 'not.md', icerik: 'gövde' }]);
  assert.equal(ikinci.yeni.length, 0);
});

test('yazma kapısı: içerik istenen dosyaya birebir yazılır', () => {
  const kok = mkdtempSync(`${tmpdir()}/triage-icerik-`);
  const yol = raporYaz('reports/rapor.md', '# rapor\n- madde', kok);
  assert.equal(readFileSync(yol, 'utf8'), '# rapor\n- madde');
});
