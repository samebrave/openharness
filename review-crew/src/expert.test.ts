/** ağsız uzman testleri: önem normalizasyonu, güven parse'ı, bulgu çıkarımı. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOnem, parseGuven, parseBulgular } from './expert.ts';

test('normalizeOnem: diakritikli ve büyük yazımlar enum\'a iner', () => {
  assert.equal(normalizeOnem('Yüksek'), 'yuksek');
  assert.equal(normalizeOnem('KRİTİK'), 'kritik');
  assert.equal(normalizeOnem('Düşük'), 'dusuk');
  assert.equal(normalizeOnem('Orta'), 'orta');
});

test('normalizeOnem: tanınmayan değer varsayılana iner (sessiz kayıp yok)', () => {
  assert.equal(normalizeOnem('acil'), 'orta');
  assert.equal(normalizeOnem(''), 'orta');
});

test('parseGuven: geçerli değer okunur, aralık dışı ve eksik 0.5 olur', () => {
  assert.equal(parseGuven('{"guven": 0.9, "bulgular": []}'), 0.9);
  assert.equal(parseGuven('{"guven": 1.7, "bulgular": []}'), 0.5);
  assert.equal(parseGuven('{"guven": -0.1, "bulgular": []}'), 0.5);
  assert.equal(parseGuven('hiç guven yok'), 0.5);
});

test('parseBulgular: JSON içindeki bulgular çıkar, şema dışı metin boş liste verir', () => {
  const bulgular = parseBulgular('{"bulgular": [{"dosya": "a.ts", "satir": 3, "onem": "kritik", "baslik": "secret", "aciklama": "anahtar gömülü"}]}');
  assert.equal(bulgular.length, 1);
  assert.equal(bulgular[0].dosya, 'a.ts');
  assert.deepEqual(parseBulgular('json yok'), []);
});

test('parseBulgular: bulgular alanı dizi değilse boş liste', () => {
  assert.deepEqual(parseBulgular('{"bulgular": "tek satır yazı"}'), []);
});
