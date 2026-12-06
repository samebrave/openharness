/** Görev 2 demo: tek uzman, ayrı bağlam, yapılandırılmış bulgu. */
import { readFileSync } from 'node:fs';
import { loadConfig } from '../../loopkit/src/env.ts';
import { runExpert } from './expert.ts';

const icerik = readFileSync(new URL('../demo/DemoService.kt', import.meta.url), 'utf8');

const sonuc = await runExpert({
  subtaskId: 'demo-g2-01',
  rol: 'guvenlik',
  dosyalar: [{ yol: 'demo/DemoService.kt', icerik }],
  config: loadConfig(),
});

console.log(`uzman: ${sonuc.rol} · token: ${sonuc.kullanilanToken} · güven: ${sonuc.guven}`);
for (const b of sonuc.bulgular) {
  console.log(`  [${b.onem}] ${b.dosya}:${b.satir} — ${b.baslik}`);
}
