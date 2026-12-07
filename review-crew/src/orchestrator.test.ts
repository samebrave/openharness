/** ağsız orkestratör testleri: hata izolasyonu, zaman aşımı, timer temizliği — sahte uzmanla. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Config } from '../../loopkit/src/env.ts';
import type { Result } from './contract.ts';
import type { UzmanIstegi } from './expert.ts';
import { runCrew } from './orchestrator.ts';

const cfg = {} as Config;

async function sahteSonuc(istek: UzmanIstegi): Promise<Result> {
  return {
    subtaskId: istek.subtaskId,
    rol: istek.rol,
    bulgular: [],
    kullanilanToken: 0,
    guven: 0.9,
  };
}

test('hata izolasyonu: biri patlarsa diğerleri tamamlanır, hata rolüyle taşınır', async () => {
  const calistir = async (istek: UzmanIstegi): Promise<Result> => {
    if (istek.rol === 'guvenlik') throw new Error('model 404');
    return sahteSonuc(istek);
  };
  const sonuc = await runCrew(['guvenlik', 'performans', 'api-uyum'], [], cfg, 's1', undefined, calistir);
  assert.equal(sonuc.sonuclar.length, 2);
  assert.equal(sonuc.hatalar.length, 1);
  assert.equal(sonuc.hatalar[0].rol, 'guvenlik');
  assert.match(sonuc.hatalar[0].hata, /model 404/);
});

test('zaman aşımı: yavaş uzman düşer, diğerleri döner — süre kısa tutulabilir', async () => {
  const calistir = async (istek: UzmanIstegi): Promise<Result> => {
    if (istek.rol === 'performans') await new Promise((r) => setTimeout(r, 400));
    return sahteSonuc(istek);
  };
  const sonuc = await runCrew(['guvenlik', 'performans'], [], cfg, 's1', undefined, calistir, 50);
  assert.equal(sonuc.sonuclar.length, 1);
  assert.equal(sonuc.hatalar[0].rol, 'performans');
  assert.match(sonuc.hatalar[0].hata, /zaman aşımı/);
});

test('zaman aşımı timer\'ı temizlenir: koşum bitince süreç bekletilmez', async () => {
  const baslangic = Date.now();
  await runCrew(['guvenlik'], [], cfg, 's1', undefined, sahteSonuc, 60_000);
  // timer sızıntısı olsaydı node --test süreci 60 s beklerdi; süreç anında döner
  assert.ok(Date.now() - baslangic < 5_000);
});

test('rol override: istenen role özel config geçer', async () => {
  const ozel = { model: 'ozel-model' } as Config;
  let gorulenModel = '';
  const calistir = async (istek: UzmanIstegi): Promise<Result> => {
    if (istek.rol === 'api-uyum') gorulenModel = istek.config.model;
    return sahteSonuc(istek);
  };
  await runCrew(['guvenlik', 'api-uyum'], [], cfg, 's1', { 'api-uyum': ozel }, calistir);
  assert.equal(gorulenModel, 'ozel-model');
});
