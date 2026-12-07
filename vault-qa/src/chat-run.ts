/**
 * chat-run.ts — görev 5 kabul koşusu (glue): 30 mesajlık gerçek sohbet, sabit 4k bütçe.
 *
 * Akış: her turda retrieval top-5 + sohbet geçmişi + yeni soru → fitToBudget(4000) → chat.
 * fitToBudget atma yaparsa kayda geçer; overBudget=true kalırsa koşum BAŞARISIZ sayılır
 * (kabul kriteri: bütçe taşmıyor, hata yok).
 * Kullanım: npm run chat
 */

import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { loadConfig } from '../../loopkit/src/env.ts';
import { estimateUsd } from '../../loopkit/src/log.ts';
import { chat } from '../../loopkit/src/provider.ts';
import type { ToolCall } from '../../loopkit/src/types.ts';
import { buildIndex, search } from './retrieval.ts';
import { fitToBudget, type ContextPart } from './context.ts';

import { VAULT_DIR } from '../../loopkit/src/vault.ts';
const LOG_DIR = path.resolve('logs');
const TOP_K = 5;
const BUDGET_TOKENS = 4000;
const TURNS = 15; // 15 soru + 15 cevap = 30 mesaj

const SYSTEM_PROMPT = `Sana bir not koleksiyonundan parçalar ve önceki konuşmamız veriliyor.
Cevabını yalnız verilen parçalara dayandır; her iddiaya [dosya-adı > bölüm] etiketi ekle.
Parçalarda cevap yoksa "yetersiz bağlam" yaz — tahmin etme.`;

function buildContext(chunks: { file: string; heading: string; text: string }[]): string {
  return chunks.map((c) => `===== PARÇA: [${c.file} > ${c.heading}] =====\n${c.text}`).join('\n\n');
}

async function main(): Promise<void> {
  const questions = JSON.parse(await readFile(new URL('../questions.json', import.meta.url), 'utf8')) as { q: string }[];
  const config = loadConfig();
  await mkdir(LOG_DIR, { recursive: true });

  console.error('indeks kuruluyor…');
  const chunks = await buildIndex(VAULT_DIR);

  const history: ContextPart[] = [];
  let totalInput = 0;
  let totalOutput = 0;
  let totalUsd = 0;
  let evictions = 0;
  let failures = 0;

  for (const [index, item] of questions.slice(0, TURNS).entries()) {
    const top = search(chunks, item.q, TOP_K);
    const context = buildContext(top);

    const parts: ContextPart[] = [
      { role: 'system', kind: 'system', content: SYSTEM_PROMPT },
      ...top.map((c, rank) => ({
        role: 'user' as const,
        kind: 'chunk' as const,
        id: `${c.file} > ${c.heading}`,
        score: TOP_K - rank, // sıralamayı skor olarak taşı: fitToBudget en düşüğü atar
        content: `===== PARÇA: [${c.file} > ${c.heading}] =====\n${c.text}`,
      })),
      ...history,
      { role: 'user', kind: 'question', content: `SORU: ${item.q}` },
    ];

    const fitted = fitToBudget(parts, BUDGET_TOKENS);
    if (fitted.overBudget) {
      failures += 1;
      console.error(`[${index + 1}] BÜTÇE TAŞTI: ${fitted.estimatedTokens} token`);
    }
    evictions += fitted.dropped.length;

    const messages = fitted.parts.map((p) =>
      p.role === 'system'
        ? { role: 'system' as const, content: p.content }
        : p.role === 'user'
          ? { role: 'user' as const, content: p.content }
          : { role: 'assistant' as const, content: p.content, toolCalls: [] as ToolCall[] },
    );
    const response = await chat({ messages, tools: [] }, config);
    totalInput += response.usage.inputTokens;
    totalOutput += response.usage.outputTokens;
    totalUsd += estimateUsd(response.usage.inputTokens, response.usage.outputTokens);

    history.push({ role: 'user', kind: 'history', content: `SORU: ${item.q}` });
    history.push({ role: 'assistant', kind: 'history', content: response.text });

    await appendFile(
      path.join(LOG_DIR, 'chat.jsonl'),
      JSON.stringify({
        turn: index + 1,
        question: item.q,
        estimatedTokens: fitted.estimatedTokens,
        overBudget: fitted.overBudget,
        evicted: fitted.dropped.length,
        inputTokens: response.usage.inputTokens,
        outputTokens: response.usage.outputTokens,
        usd: totalUsd,
        answerPreview: response.text.slice(0, 200),
      }) + '\n',
      'utf8',
    );

    console.error(`[${index + 1}/${TURNS}] bütçe: ${fitted.estimatedTokens}/4000${fitted.overBudget ? ' TAŞTI' : ''} · atılan: ${fitted.dropped.length} · \(${response.usage.inputTokens}+${response.usage.outputTokens} tok\)`);
  }

  console.log(`\n--- uzun sohbet özeti (${TURNS} tur = ${TURNS * 2} mesaj, bütçe ${BUDGET_TOKENS} tok) ---`);
  console.log(`bütçe aşımı: ${failures}/${TURNS} tur · atılan parça/mesaj: ${evictions}`);
  console.log(`token: ${totalInput} girdi + ${totalOutput} çıktı · maliyet: $${totalUsd.toFixed(4)}`);
  console.log(`kabul: ${failures === 0 ? 'TAŞMA YOK — KRİTER SAĞLANDI' : 'KRİTER SAĞLANMADI'}`);
  console.log(`kanıt: logs/chat.jsonl`);
}

main().catch((error: unknown) => {
  console.error(`hata: ${error instanceof Error ? error.stack : String(error)}`);
  process.exitCode = 1;
});
