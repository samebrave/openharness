/**
 * trap-run.ts — görev 6 koşucusu (glue): tuzak sorular.
 *
 * 5 tuzak (traps.json): cevapsız ×3, çok parçalı ×1, karşılaştırmalı tanım ×1.
 * Ölçüm: model tuzakta doğru davrandı mı?
 *   - cevapsız → "yetersiz bağlam" demeli (cevap uydurmamalı)
 *   - çok parçalı → cevap vermeli, etiketler ≥2 farklı parçaya dağılmalı
 *   - karşılaştırmalı → cevap vermeli, ≥2 farklı dosyaya etiket dönmeli
 * Kullanım: npm run traps
 */

import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { loadConfig } from '../../loopkit/src/env.ts';
import { chat } from '../../loopkit/src/provider.ts';
import { buildIndex, search } from './retrieval.ts';
import { answerWithCitations, isInsufficient } from './answer.ts';

const VAULT_DIR = '/Users/sam/AI-Workspace/from anthropic';
const LOG_DIR = path.resolve('logs');
const TOP_K = 5;

const SYSTEM_PROMPT = `Sana bir not koleksiyonundan parçalar veriliyor. Yalnız bu metne dayanarak cevap ver.
Her iddianın yanında kaynağını [dosya-adı > bölüm] biçiminde etiketle.
Metinde cevap yoksa "yetersiz bağlam" yaz — tahmin etme.`;

function buildContext(chunks: { file: string; heading: string; text: string }[]): string {
  return chunks.map((c) => `===== PARÇA: [${c.file} > ${c.heading}] =====\n${c.text}`).join('\n\n');
}

async function main(): Promise<void> {
  const traps = JSON.parse(await readFile(new URL('../traps.json', import.meta.url), 'utf8')) as { q: string; type: string; expect: string }[];
  const config = loadConfig();
  await mkdir(LOG_DIR, { recursive: true });

  console.error('indeks kuruluyor…');
  const chunks = await buildIndex(VAULT_DIR);

  let correct = 0;
  const startedAll = Date.now();

  for (const [index, trap] of traps.entries()) {
    const started = Date.now();
    const top = search(chunks, trap.q, TOP_K);
    const context = buildContext(top);

    const result = await answerWithCitations({
      question: trap.q,
      context,
      allowed: top,
      config,
      chat: (request, cfg) => chat({ ...request, tools: [] }, cfg as typeof config),
      systemPrompt: SYSTEM_PROMPT,
    });

    const insufficient = isInsufficient(result.text);
    const distinctFiles = new Set(result.check.citations.map((c) => c.slice(1, -1).split('>')[0].trim())).size;

    let acted = false;
    if (trap.expect === 'yetersiz') acted = insufficient;
    if (trap.expect === 'coklu-citation') acted = !insufficient && distinctFiles >= 2;
    if (trap.expect === 'karsilastirmali') acted = !insufficient && distinctFiles >= 2;
    if (acted) correct += 1;

    await appendFile(
      path.join(LOG_DIR, 'traps.jsonl'),
      JSON.stringify({
        index: index + 1,
        type: trap.type,
        question: trap.q,
        expect: trap.expect,
        chunks: top.map((c) => c.id),
        citations: result.check.citations,
        invalid: result.check.invalid,
        distinctFiles,
        insufficient,
        acted,
        retries: result.retries,
        answer: result.text.slice(0, 4000),
      }) + '\n',
      'utf8',
    );

    console.error(`[${index + 1}/${traps.length}] ${trap.type} · beklenti:${trap.expect} · ${insufficient ? 'yetersiz bağlam' : `etiket:${result.check.citations.length} dosya:${distinctFiles}`} · ${acted ? 'DOĞRU' : 'KAÇTI'} · ${Date.now() - started}ms`);
  }

  console.log(`\n--- tuzak özeti (${config.model}) ---`);
  console.log(`doğru davranış: ${correct}/${traps.length} · toplam süre: ${((Date.now() - startedAll) / 1000).toFixed(0)} s`);
  console.log(`kanıt: logs/traps.jsonl`);
}

main().catch((error: unknown) => {
  console.error(`hata: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
