/** contract.ts şema testleri — ağsız, saf doğrulama. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateResult, validateSubtask } from './contract.ts';

const gecerliFinding = {
  dosya: 'src/loop.ts',
  satir: 67,
  onem: 'yuksek',
  baslik: 'Ana thread IO',
  aciklama: 'runCommand main threadde çalışıyor.',
};

test('geçerli Subtask kabul edilir', () => {
  const s = validateSubtask({ id: 's1', rol: 'guvenlik', dosyalar: ['src/loop.ts'] });
  assert.equal(s.hata, null);
  assert.equal(s.sonuc?.dosyalar.length, 1);
});

test('boş dosya listesi reddedilir', () => {
  const s = validateSubtask({ id: 's1', rol: 'guvenlik', dosyalar: [] });
  assert.equal(s.sonuc, null);
  assert.match(s.hata ?? '', /dosyalar/);
});

test('bilinmeyen rol reddedilir', () => {
  const s = validateSubtask({ id: 's1', rol: 'ceo', dosyalar: ['a.ts'] });
  assert.equal(s.sonuc, null);
  assert.match(s.hata ?? '', /rol/);
});

test('geçerli Result kabul edilir', () => {
  const r = validateResult({
    subtaskId: 's1',
    rol: 'guvenlik',
    bulgular: [gecerliFinding],
    kullanilanToken: 512,
    guven: 0.8,
  });
  assert.equal(r.hata, null);
  assert.equal(r.sonuc?.bulgular[0].satir, 67);
});

test('satırsız bulgu reddedilir — sentez dosya:satır ister', () => {
  const r = validateResult({
    subtaskId: 's1',
    rol: 'guvenlik',
    bulgular: [{ dosya: 'src/loop.ts', onem: 'kritik', baslik: 'x', aciklama: 'y' }],
  });
  assert.equal(r.sonuc, null);
  assert.match(r.hata ?? '', /satir/);
});

test('güven 0-1 dışındaysa reddedilir', () => {
  const r = validateResult({
    subtaskId: 's1',
    rol: 'guvenlik',
    bulgular: [],
    kullanilanToken: 0,
    guven: 1.5,
  });
  assert.equal(r.sonuc, null);
  assert.match(r.hata ?? '', /guven/);
});
