/** ağsız judge testleri: parseVerdict şema dayanıklılığı + prompt kurulumu. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseVerdict, buildJudgeUserPrompt, JUDGE_PASS_SCORE } from './judge-prompt.ts';

test('parseVerdict: şemaya uygun çıktı aynen çözülür', () => {
  const v = parseVerdict('{"score": 8, "gerekce": "tam", "eksikler": ["madde 3"]}');
  assert.ok(v);
  assert.equal(v.score, 8);
  assert.equal(v.gerekce, 'tam');
  assert.deepEqual(v.eksikler, ['madde 3']);
});

test('parseVerdict: JSON çevresindeki metin bozmasın (model konuşması)', () => {
  const v = parseVerdict('İşte değerlendirmem:\n{"score": 9, "gerekce": "temiz", "eksikler": []}\nİyi çalışmalar.');
  assert.ok(v);
  assert.equal(v.score, 9);
});

test('parseVerdict: skor 0-10 aralığına sıkıştırılır', () => {
  const yuksek = parseVerdict('{"score": 15, "gerekce": "x"}');
  const dusuk = parseVerdict('{"score": -3, "gerekce": "x"}');
  const kesirli = parseVerdict('{"score": 7.6, "gerekce": "x"}');
  assert.equal(yuksek?.score, 10);
  assert.equal(dusuk?.score, 0);
  assert.equal(kesirli?.score, 8);
});

test('parseVerdict: score sayı değilse şema dışı — null (judge hatası, görev hatası değil)', () => {
  assert.equal(parseVerdict('{"score": "8", "gerekce": "x"}'), null);
});

test('parseVerdict: gerekce yoksa null', () => {
  assert.equal(parseVerdict('{"score": 8}'), null);
});

test('parseVerdict: hiç JSON yoksa null', () => {
  assert.equal(parseVerdict('model JSON yazmayı unuttu'), null);
});

test('parseVerdict: eksikler dizi değilse boş listeye iner', () => {
  const v = parseVerdict('{"score": 6, "gerekce": "x", "eksikler": "yok"}');
  assert.ok(v);
  assert.deepEqual(v.eksikler, []);
});

test('buildJudgeUserPrompt: görev ve cevap prompt\'a taşınır, altın cevap taşınmaz', () => {
  const p = buildJudgeUserPrompt('görev metni', 'ajan cevabı');
  assert.match(p, /görev metni/);
  assert.match(p, /ajan cevabı/);
});

test('geçme eşiği 7: rubric ile tutarlı', () => {
  assert.equal(JUDGE_PASS_SCORE, 7);
});
