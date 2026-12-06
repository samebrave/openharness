/** tekrarEle — sentez öncesi programatik tekrar eleme testi (ağsız). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tekrarEle } from './synthesize.ts';
import type { Result } from './contract.ts';

function sonuc(bulguSatirlari: { dosya: string; satir: number; baslik: string }[]): Result {
  return {
    subtaskId: 't1',
    rol: 'guvenlik',
    bulgular: bulguSatirlari.map((b) => ({ ...b, onem: 'orta', aciklama: 'a' })),
    kullanilanToken: 0,
    guven: 0.5,
  } as unknown as Result;
}

test('aynı dosya+satır tekrarı tek maddeye iner', () => {
  const giris = sonuc([
    { dosya: 'a.ts', satir: 5, baslik: 'x' },
    { dosya: 'a.ts', satir: 5, baslik: 'x tekrar' },
    { dosya: 'a.ts', satir: 9, baslik: 'farklı' },
  ]);
  const cikti = tekrarEle([giris]);
  assert.equal(cikti[0].bulgular.length, 2);
});

test('farklı dosyalarda aynı satır tekrar sayılmaz', () => {
  const giris = sonuc([
    { dosya: 'a.ts', satir: 5, baslik: 'x' },
    { dosya: 'b.ts', satir: 5, baslik: 'y' },
  ]);
  const cikti = tekrarEle([giris]);
  assert.equal(cikti[0].bulgular.length, 2);
});
