/**
 * Görev 5-6: model katmanı ölçümü + bilinen 5 kusurlu dosyada yakalama oranı.
 * İşçiler (3 uzman) = gpt-oss-20b, sentezci = gpt-oss-120b.
 * Koşum: tsx --env-file-if-exists=../loopkit/.env src/katman-run.ts
 */
import { readFileSync } from 'node:fs';
import { loadConfig } from '../../loopkit/src/env.ts';
import { chat } from '../../loopkit/src/provider.ts';
import { runCrew } from './orchestrator.ts';
import { runSentezci } from './synthesize.ts';

const config = loadConfig();
const katmanliConfig = { ...config, model: 'openai/gpt-oss-120b' };

const dosyalar = [
  { yol: 'demo/DefectsService.kt', icerik: readFileSync(new URL('../demo/DefectsService.kt', import.meta.url), 'utf8') },
];

// Bilinen 5 kusur: satır referansları demo/DefectsService.kt'ye göre sabit.
const KUSURLAR = [
  { satir: 8, anahtar: 'secret' },
  { satir: 12, anahtar: 'yetki' },
  { satir: 16, anahtar: 'main-thread IO' },
  { satir: 20, anahtar: 'SQL enjeksiyonu' },
  { satir: 24, anahtar: 'yutulan istisna' },
];

const baslangic = Date.now();
const crew = await runCrew(['guvenlik', 'performans', 'api-uyum'], dosyalar, config, 'katman-demo');
const sentez = await runSentezci(crew.sonuclar, katmanliConfig);
const sure = (Date.now() - baslangic) / 1000;

const tumBulgular = crew.sonuclar.flatMap((s) => s.bulgular);
const yakalanan = KUSURLAR.filter((k) =>
  tumBulgular.some((b) => Math.abs(b.satir - k.satir) <= 5),
);
const yanlisPozitif = tumBulgular.filter((b) =>
  !KUSURLAR.some((k) => Math.abs(b.satir - k.satir) <= 5),
);

const uzmanCikti = crew.sonuclar.reduce((t, s) => t + s.kullanilanToken, 0);
console.log(`süre: ${sure} s · uzman hata: ${crew.hatalar.length} · bulgu: ${tumBulgular.length}`);
console.log(`token — işçiler (3×20b): ${uzmanCikti} çıktı · sentezci (120b): ${sentez.inputToken} girdi / ${sentez.outputToken} çıktı`);
console.log(`yakalama: ${yakalanan.length}/5 (${yakalanan.map((k) => k.anahtar).join(', ')})`);
console.log(`yanlış pozitif: ${yanlisPozitif.length}`);
console.log('\n--- sentezci raporu ---\n' + sentez.rapor);
