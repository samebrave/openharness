/** Görev 3+4 demo: 3 uzman paralel → sentezci → dosya:satır referanslı rapor. */
import { readFileSync } from 'node:fs';
import { loadConfig } from '../../loopkit/src/env.ts';
import { runCrew } from './orchestrator.ts';
import { runSentezci } from './synthesize.ts';

const config = loadConfig();
const dosyalar = [
  { yol: 'demo/DemoService.kt', icerik: readFileSync(new URL('../demo/DemoService.kt', import.meta.url), 'utf8') },
];

const baslangic = Date.now();
const crew = await runCrew(['guvenlik', 'performans', 'api-uyum'], dosyalar, config, 'demo-g34');
const havuzSuresi = Date.now() - baslangic;

console.log(`havuz: ${crew.sonuclar.length} uzman tamam, ${crew.hatalar.length} hata · havuz süresi ${havuzSuresi} ms`);
for (const h of crew.hatalar) console.log(`  eksik kapsam: ${h.rol} — ${h.hata}`);

const sentez = await runSentezci(crew.sonuclar, config);
console.log(`sentezci: ${sentez.inputToken} girdi / ${sentez.outputToken} çıktı token`);
console.log(sentez.rapor);
