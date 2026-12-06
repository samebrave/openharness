/** Görev 3 kabul kıyası: tek ajan (3 rol tek çağrıda) süre+token ölçümü. */
import { readFileSync } from 'node:fs';
import { loadConfig } from '../../loopkit/src/env.ts';
import { chat } from '../../loopkit/src/provider.ts';

const config = loadConfig();
const dosya = readFileSync(new URL('../demo/DemoService.kt', import.meta.url), 'utf8');
const talimat = 'guvenlik: yetki kontrolü eksikliği, sabitlenmiş secret, güvensiz IO\nperformans: ana threadde IO, gereksiz nesne üretimi\napi-uyum: public API yüzeyinin bozulması';

const baslangic = Date.now();
const cevap = await chat({ messages: [
  { role: 'system', content: `Sen bir kod inceleyicisin. Üç rolde birden incele:\n${talimat}\nÇıktı: yalnız JSON {"bulgular":[...]}.` },
  { role: 'user', content: `Şu dosyayı incele:\n\n--- demo/DemoService.kt ---\n${dosya}` },
], tools: [] }, config);
console.log(`tek ajan: ${(Date.now() - baslangic) / 1000} s · ${cevap.usage?.outputTokens ?? '?'} çıktı token · ${cevap.usage?.inputTokens ?? '?'} girdi token`);
console.log(cevap.text?.slice(0, 400));
