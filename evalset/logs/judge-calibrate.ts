// Judge kalibrasyonu: vault-qa answer.jsonl'dan 10 cevabı judge'a puanlat.
// Kullanıcının insan puanlarıyla kıyas için. Tek seferlik betik.
import { readFileSync, writeFileSync } from 'node:fs';
import { chat } from '../../loopkit/src/provider.ts';
import { loadConfig } from '../../loopkit/src/env.ts';
import { JUDGE_MODEL, JUDGE_SYSTEM_PROMPT, buildJudgeUserPrompt, parseVerdict } from '../../evalset/src/judge-prompt.ts';
import type { Config } from '../../loopkit/src/types.ts';

const PICK = [1, 2, 5, 8, 10, 11, 13, 16, 18, 19];
const raw = readFileSync('../vault-qa/logs/answer.jsonl', 'utf8')
  .trim().split('\n').map((l) => JSON.parse(l));
const picked = raw.filter((r: any) => PICK.includes(r.index));

const agentConfig = loadConfig();
const judgeConfig: Config = { ...agentConfig, model: JUDGE_MODEL };
const judgeChain: Config[] = [{ ...judgeConfig, model: 'openai/gpt-oss-120b' }];

const out: any[] = [];
for (const r of picked) {
  let verdict = null;
  for (const cfg of judgeChain) {
    for (let attempt = 1; attempt <= 3 && !verdict; attempt++) {
      try {
        const resp = await chat(
          { messages: [
            { role: 'system', content: JUDGE_SYSTEM_PROMPT },
            { role: 'user', content: buildJudgeUserPrompt(r.question, r.answer) },
          ], tools: [] },
          cfg,
        );
        verdict = parseVerdict(resp.text ?? '');
        if (!verdict) { console.error(`${r.index}: deneme ${attempt} şema hatası`); writeFileSync(`logs/judge-raw-${r.index}.txt`, resp.text ?? '(boş)'); }
      } catch (e) {
        console.error(`${r.index}: deneme ${attempt} hata: ${e instanceof Error ? e.message.slice(0, 100) : e}`);
      }
    }
    if (verdict) { out.push({ index: r.index, question: r.question, judgeModel: cfg.model, score: verdict.score, gerekce: verdict.gerekce }); break; }
  }
  if (!verdict) out.push({ index: r.index, question: r.question, judgeModel: null, score: null, gerekce: 'judge puanlayamadı' });
}
writeFileSync('logs/judge-skor.jsonl', out.map((o) => JSON.stringify(o)).join('\n') + '\n');
console.log(out.map((o) => `${o.index}: ${o.score ?? '-'} (${o.judgeModel})`).join('\n'));
