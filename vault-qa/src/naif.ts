/**
 * naif.ts — aşama 2, görev 1: naif taban.
 *
 * Kararlar (ajan yazdı; kullanıcı finalde gözden geçirebilir):
 *  - Brief'teki "tüm notları tek bağlama koy" tam korpus için fiziksel olarak imkansız:
 *    1.46 MB ≈ ~430k token, gpt-oss-20b bağlamı 131k. Bu yüzden naif'in çalıştırılabilir
 *    hali: her soru için bağlam = sorunun eşlendiği TEK ders klasörünün tüm notları.
 *    Klasör seçimi retrieval değil, sabit eşleme (questions.json'daki `course` alanı).
 *  - `claude certified developer foundations` (892k karakter ≈ 255k token) tek başına bile
 *    sığmaz; bu klasörden soru sorulmaz, ölçüm notu olarak kaydedilir.
 *  - Provider/döngü kodu loopkit'ten yeniden kullanılır (kopya yok); tool'suz tek çağrı.
 *  - Çıktı: logs/naif.jsonl (soru başına) + stdout özeti (kaynaksız oran, toplam token).
 *
 * Kullanım: npm run naif
 */

import { readFile, readdir, appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { loadConfig } from '../../loopkit/src/env.ts';
import { chat } from '../../loopkit/src/provider.ts';

const VAULT_DIR = '/Users/sam/AI-Workspace/from anthropic';
const LOG_DIR = path.resolve('logs');

type Question = { q: string; course: string };

const SYSTEM_PROMPT = `Sana bir not koleksiyonunun tamamı veriliyor. Yalnız bu metne dayanarak cevap ver.
Her iddianın yanında kaynağını [dosya-adı > bölüm] biçiminde etiketle.
Metinde cevap yoksa "yetersiz bağlam" yaz — tahmin etme.`;

async function readCourse(course: string): Promise<string> {
  const dir = path.join(VAULT_DIR, course);
  const entries = (await readdir(dir, { withFileTypes: true })).filter((e) => e.isFile() && e.name.endsWith('.md'));
  const parts: string[] = [];
  for (const entry of entries) {
    const content = await readFile(path.join(dir, entry.name), 'utf8');
    parts.push(`===== NOT: ${course} > ${entry.name.replace(/\.md$/, '')} =====\n${content}`);
  }
  return parts.join('\n\n');
}

/** Etiketleri cevap metninden çıkar: [bir şey > bir şey] deseni. */
function extractCitations(answer: string): string[] {
  return [...answer.matchAll(/\[([^\]\[]+)>([^\]\[]*)\]/g)].map((m) => m[0]);
}

async function main(): Promise<void> {
  const questions = JSON.parse(await readFile(new URL('../questions.json', import.meta.url), 'utf8')) as Question[];
  const config = loadConfig();
  await mkdir(LOG_DIR, { recursive: true });

  let totalInput = 0;
  let totalOutput = 0;
  let totalUsd = 0;
  let uncited = 0;
  let insufficient = 0;
  const startedAll = Date.now();

  for (const [index, question] of questions.entries()) {
    const started = Date.now();
    const context = await readCourse(question.course);
    const response = await chat(
      {
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `KAYNAK METİN:\n\n${context}\n\n===== SORU: ${question.q}` },
        ],
        tools: [],
      },
      config,
    );

    const citations = extractCitations(response.text);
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

    await appendFile(
      path.join(LOG_DIR, 'naif.jsonl'),
      JSON.stringify({
        index: index + 1,
        course: question.course,
        question: question.q,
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

    console.error(`[${index + 1}/${questions.length}] ${question.course} · ${response.usage.inputTokens}+${response.usage.outputTokens} tok · ${Date.now() - started}ms · kaynak:${noCitation ? 'YOK' : citations.length}`);
  }

  console.log(`\n--- naif taban özeti (${config.model}) ---`);
  console.log(`soru: ${questions.length} · toplam süre: ${((Date.now() - startedAll) / 1000).toFixed(0)} s`);
  console.log(`token: ${totalInput} girdi + ${totalOutput} çıktı · maliyet: $${totalUsd.toFixed(4)}`);
  console.log(`kaynaksız cevap: ${uncited}/${questions.length} · "yetersiz bağlam": ${insufficient}/${questions.length}`);
  console.log(`kanıt: logs/naif.jsonl`);
}

main().catch((error: unknown) => {
  console.error(`hata: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
