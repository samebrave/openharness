/**
 * answer-run.ts — görev 3 koşucusu (glue): retrieval + citation zorunluluğu.
 *
 * retrieve-run.ts ile aynı set; cevap answerWithCitations'tan geçer — uydurma etiket
 * kodla yakalanır, tek düzeltme turu verilir. Ölçüm: uydurma kaynak oranı (hedef 0).
 * Kullanım: npm run answer
 */

import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { loadConfig } from '../../loopkit/src/env.ts';
import { chat } from '../../loopkit/src/provider.ts';
import { buildIndex, search } from './retrieval.ts';
import { answerWithCitations } from './answer.ts';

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
  const questions = JSON.parse(await readFile(new URL('../questions.json', import.meta.url), 'utf8')) as { q: string; course: string }[];
  const config = loadConfig();
  await mkdir(LOG_DIR, { recursive: true });

  console.error('indeks kuruluyor…');
  const chunks = await buildIndex(VAULT_DIR);
  console.error(`indeks: ${chunks.length} parça`);

  let totalInput = 0;
  let totalOutput = 0;
  let totalUsd = 0;
  let unresolvable = 0;
  let insufficient = 0;
  let noCitation = 0;
  const startedAll = Date.now();

  for (const [index, question] of questions.entries()) {
    const started = Date.now();
    const top = search(chunks, question.q, TOP_K);
    const context = buildContext(top);

    const result = await answerWithCitations({
      question: question.q,
      context,
      allowed: top,
      config,
      chat: (request, cfg) => chat({ ...request, tools: [] }, cfg as typeof config),
      systemPrompt: SYSTEM_PROMPT,
    });

    const saysInsufficient = result.text.includes('yetersiz bağlam');
    if (result.unresolvable) unresolvable += 1;
    if (saysInsufficient) insufficient += 1;
    if (result.check.citations.length === 0 && !saysInsufficient) noCitation += 1;
    totalInput += result.usage.inputTokens;
    totalOutput += result.usage.outputTokens;
    totalUsd += Number(
      ((result.usage.inputTokens / 1e6) * Number(process.env.PRICE_IN_PER_M ?? 0) +
        (result.usage.outputTokens / 1e6) * Number(process.env.PRICE_OUT_PER_M ?? 0)).toFixed(6),
    );

    console.error(`[${index + 1}/${questions.length}] etiket:${result.check.citations.length} geçersiz:${result.check.invalid.length} · düzeltme:${result.retries} · ${saysInsufficient ? 'yetersiz bağlam' : 'cevap'} · ${Date.now() - started}ms`);

    await appendFile(
      path.join(LOG_DIR, 'answer.jsonl'),
      JSON.stringify({
        index: index + 1,
        course: question.course,
        question: question.q,
        chunks: top.map((c) => c.id),
        citations: result.check.citations,
        invalid: result.check.invalid,
        retries: result.retries,
        unresolvable: result.unresolvable,
        saysInsufficient,
        
        answer: result.text.slice(0, 4000),
      }) + '\n',
      'utf8',
    );
  }

  console.log(`\n--- citation zorunluluğu özeti (${config.model}) ---`);
  console.log(`soru: ${questions.length} · toplam süre: ${((Date.now() - startedAll) / 1000).toFixed(0)} s`);
  console.log(`çözülemedi (uydurma etiket kaldı): ${unresolvable}/${questions.length}`);
  console.log(`kaynaksız (etiketsiz ama bilmiyorum değil): ${noCitation}/${questions.length} · "yetersiz bağlam": ${insufficient}/${questions.length}`);
  console.log(`kanıt: logs/answer.jsonl`);
}

main().catch((error: unknown) => {
  console.error(`hata: ${error instanceof Error ? error.stack : String(error)}`);
  process.exitCode = 1;
});
