/**
 * retrieve-run.ts — görev 2 koşucusu (glue, ajan-devredilebilir).
 *
 * naif.ts ile aynı soru seti, aynı sistem prompt'u, aynı ölçüm çıktısı — tek fark
 * bağlam: ders klasörünün tamamı yerine retrieval'ın seçtiği en iyi 5 parça.
 * Karşılaştırma geçerliliği için prompt'a dokunulmadı.
 *
 * Kullanım: npm run retrieval
 */

import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadConfig } from '../../loopkit/src/env.ts';
import { chat } from '../../loopkit/src/provider.ts';
import { buildIndex, search, type Chunk } from './retrieval.ts';

const VAULT_DIR = '/Users/sam/AI-Workspace/from anthropic';
const LOG_DIR = path.resolve('logs');
const TOP_K = 5;

const SYSTEM_PROMPT = `Sana bir not koleksiyonundan parçalar veriliyor. Yalnız bu metne dayanarak cevap ver.
Her iddianın yanında kaynağını [dosya-adı > bölüm] biçiminde etiketle.
Metinde cevap yoksa "yetersiz bağlam" yaz — tahmin etme.`;

/** Parçaları model bağlamına biçimde birleştirir; citation etiketi parça kimliğiyle birebir aynıdır. */
function buildContext(chunks: Chunk[]): string {
  return chunks.map((c) => `===== PARÇA: [${c.file} > ${c.heading}] =====\n${c.text}`).join('\n\n');
}

async function main(): Promise<void> {
  // Tek soru modu: npm run retrieval -- "soru" — vault'ta elle sınama için.
  const single = process.argv.slice(2).join(' ').trim();
  const all = JSON.parse(await readFile(new URL('../questions.json', import.meta.url), 'utf8')) as { q: string; course: string }[];
  const questions = single ? [{ q: single, course: '(kendi sorunuz)' }] : all;
  const config = loadConfig();
  await mkdir(LOG_DIR, { recursive: true });

  console.error('indeks kuruluyor…');
  const chunks = await buildIndex(VAULT_DIR);
  console.error(`indeks: ${chunks.length} parça`);

  let totalInput = 0;
  let totalOutput = 0;
  let totalUsd = 0;
  let uncited = 0;
  let insufficient = 0;
  const startedAll = Date.now();
  const lines: string[] = [];

  for (const [index, question] of questions.entries()) {
    const started = Date.now();
    const top = search(chunks, question.q, TOP_K);
    const context = buildContext(top);

    const response = await chat(
      {
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `KAYNAK PARÇALAR:\n\n${context}\n\n===== SORU: ${question.q}` },
        ],
        tools: [],
      },
      config,
    );

    const citations = [...response.text.matchAll(/\[([^\]\[]+)>([^\]\[]*)\]/g)].map((m) => m[0]);
    const noCitation = citations.length === 0;
    const saysInsufficient = response.text.includes('yetersiz bağlam');
    if (noCitation) uncited += 1;
    if (saysInsufficient) insufficient += 1;
    totalInput += response.usage.inputTokens;
    totalOutput += response.usage.outputTokens;
    totalUsd += Number(
      ((response.usage.inputTokens / 1e6) * Number(process.env.PRICE_IN_PER_M ?? 0) +
        (response.usage.outputTokens / 1e6) * Number(process.env.PRICE_OUT_PER_M ?? 0)).toFixed(6),
    );

    lines.push(`## ${index + 1}. ${question.q}\n- ders: ${question.course} · parçalar: ${top.map((c) => c.id).join(' | ')}\n\n${response.text}\n`);
    await appendFile(
      path.join(LOG_DIR, 'retrieval.jsonl'),
      JSON.stringify({
        index: index + 1,
        course: question.course,
        question: question.q,
        chunks: top.map((c) => c.id),
        contextChars: context.length,
        inputTokens: response.usage.inputTokens,
        outputTokens: response.usage.outputTokens,
        ms: Date.now() - started,
        stopReason: response.stopReason,
        citations,
        noCitation,
        saysInsufficient,
        answer: response.text.slice(0, 4000),
      }) + '\n',
      'utf8',
    );

    console.error(`[${index + 1}/${questions.length}] ${response.usage.inputTokens}+${response.usage.outputTokens} tok · ${Date.now() - started}ms · kaynak:${noCitation ? 'YOK' : citations.length}${saysInsufficient ? ' · yetersiz bağlam' : ''}`);
  }

  await writeFile(path.join(LOG_DIR, 'retrieval-answers.md'), lines.join('\n'), 'utf8');

  console.log(`\n--- retrieval özeti (${config.model}, top-${TOP_K}) ---`);
  console.log(`soru: ${questions.length} · toplam süre: ${((Date.now() - startedAll) / 1000).toFixed(0)} s`);
  console.log(`token: ${totalInput} girdi + ${totalOutput} çıktı · maliyet: $${totalUsd.toFixed(4)}`);
  console.log(`kaynaksız: ${uncited}/${questions.length} · "yetersiz bağlam": ${insufficient}/${questions.length}`);
  console.log(`kanıt: logs/retrieval.jsonl + logs/retrieval-answers.md`);
}

main().catch((error: unknown) => {
  console.error(`hata: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
