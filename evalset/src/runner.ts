/**
 * runner.ts — eval koşucusu.
 *
 * Golden set → ajan koşumu → graders → (gerekiyorsa) judge → sonuç.
 *
 * Kararlar:
 *  - Modlar: --smoke (kolaylar, ~80 s) | --full (20 görev). Varsayılan --smoke.
 *  - loopkit görevleri process.chdir ile loopkit kökünde koşar (araçların cwd sözleşmesi);
 *    koşum sıralı (paralel N v1'de yok — chdir tek iplikli; kayıt: brief'ten sapma, glue düzeyi).
 *  - Judge modeli ajan modelinden farklı (ernie free); judge şema hatasında 2 retry.
 *  - Zaman aşımı: görev başına 180 s; aşarsa o görev fail (timeout) — döngü sürer.
 *  - Rapor: results.json + rapor.md (tek sayfa: pass-rate, maliyet, tur, düştüğün görevler).
 */

import { appendFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, type Config } from '../../loopkit/src/env.ts';
import { estimateUsd } from '../../loopkit/src/log.ts';
import { VAULT_DIR } from '../../loopkit/src/vault.ts';
import { chat } from '../../loopkit/src/provider.ts';
import { runTask } from '../../loopkit/src/loop.ts';
import { buildIndex, search } from '../../vault-qa/src/retrieval.ts';
import { answerWithCitations } from '../../vault-qa/src/answer.ts';
import { runGrader, type GraderResult } from './graders.ts';
import { JUDGE_MODEL, JUDGE_SYSTEM_PROMPT, buildJudgeUserPrompt, parseVerdict, JUDGE_PASS_SCORE } from './judge-prompt.ts';

// Repo kökü modülün kendi konumundan türetilir: makineye gömülü yol olmaz (CI uyumlu).
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const GOLDEN = path.join(ROOT, 'evalset/golden.json');
const OUT_DIR = path.join(ROOT, 'evalset/logs');

type GoldenTask = {
  id: string;
  level: 'kolay' | 'orta' | 'zor';
  target: 'loopkit' | 'vault-qa';
  task: string;
  setup?: string;
  control: Parameters<typeof runGrader>[0];
};

type TaskResult = {
  id: string;
  level: string;
  task: string;
  pass: boolean;
  detail: string;
  turns: number;
  usd: number;
  judgeScore?: number;
  judgeGerekce?: string;
  ms: number;
};

const SETUP_ACTIONS: Record<string, () => Promise<void>> = {
  'break-fixture': async () => {
    await writeFile(
      path.join(ROOT, 'loopkit/ornek/bozuk.json'),
      '{\n  "ad": "loopkit",\n  "surum": "0.1.0",\n  "araclar": ["read_file"],\n}\n',
    );
  },
  'clean-selam': async () => rm(path.join(ROOT, 'loopkit/ornek/selam.md'), { force: true }),
  'clean-sayilar': async () => rm(path.join(ROOT, 'loopkit/ornek/sayilar'), { recursive: true, force: true }),
  'clean-deneme': async () => rm(path.join(ROOT, 'loopkit/ornek/deneme'), { recursive: true, force: true }),
};

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`zaman aşımı (${label}, ${ms}ms)`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function main(): Promise<void> {
  const mode = process.argv.includes('--full') ? 'full' : 'smoke';
  const golden = (JSON.parse(await readFile(new URL('../golden.json', import.meta.url), 'utf8')) as { tasks: GoldenTask[] }).tasks;
  const tasks = mode === 'full' ? golden : golden.filter((t) => t.level === 'kolay');

  const agentConfig = loadConfig();
  const judgeConfig: Config = { ...agentConfig, model: JUDGE_MODEL };
  const vaultIndex = mode === 'full' || tasks.some((t) => t.target === 'vault-qa')
    ? await buildIndex(VAULT_DIR)
    : null;

  await mkdir(OUT_DIR, { recursive: true });
  await mkdir(path.join(OUT_DIR, 'results'), { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 16);
  const startedAll = Date.now();
  const results: TaskResult[] = [];

  for (const task of tasks) {
    const started = Date.now();
    if (task.setup) await SETUP_ACTIONS[task.setup]();

    let answer = '';
    let citations: string[] = [];
    let turns = 0;
    let usd = 0;

    try {
      if (task.target === 'loopkit') {
        const prevCwd = process.cwd();
        process.chdir(path.join(ROOT, 'loopkit'));
        try {
          const result = await withTimeout(runTask(task.task, agentConfig, `eval-${task.id}`), 180_000, task.id);
          answer = result.text;
          turns = result.turns;
          usd = result.usd;
        } finally {
          process.chdir(prevCwd);
        }
      } else {
        // Kır-kırmızı demosu: EVAL_BREAK=1 ile retrieval bilerek bozulur (top-5 boş) — eval kırmızıya döner.
  const top = process.env.EVAL_BREAK ? [] : search(vaultIndex!, task.task, 5);
        const context = top.map((c) => `===== PARÇA: [${c.file} > ${c.heading}] =====\n${c.text}`).join('\n\n');
        const result = await withTimeout(
          answerWithCitations({
            question: task.task,
            context,
            allowed: top,
            config: agentConfig,
            chat: (request, cfg) => chat({ ...request, tools: [] }, cfg as Config),
            systemPrompt: 'Sana bir not koleksiyonundan parçalar veriliyor. Yalnız bu metne dayanarak cevap ver. Her iddianın yanında kaynağını [dosya-adı > bölüm] biçiminde etiketle. Metinde cevap yoksa "yetersiz bağlam" yaz — tahmin etme.',
          }),
          180_000,
          task.id,
        );
        answer = result.text;
        citations = result.check.citations;
        usd = estimateUsd(result.usage.inputTokens, result.usage.outputTokens);
        turns = 1 + result.retries;
      }
    } catch (error) {
      results.push({
        id: task.id, level: task.level, task: task.task, pass: false,
        detail: `koşum hatası: ${error instanceof Error ? error.message : String(error)}`,
        turns, usd, ms: Date.now() - started,
      });
      console.error(`[${task.id}] KOŞUM HATASI`);
      continue;
    }

    let grader: GraderResult = await runGrader(task.control, { answer, citations, cwd: path.join(ROOT, 'loopkit') });

    // judge — yalnız deterministik kontrol yetmeyen görevlerde.
    if (!grader.pass && grader.needsJudge) {
      // Judge modeli free havuzda: 429 olursa yedek modele düş (ajan modeli hariç).
      const judgeChain: Config[] = [judgeConfig, { ...judgeConfig, model: 'recursive/flint-v1.1:free' }];
      let verdict = null as ReturnType<typeof parseVerdict>;
      let judgeError = '';
      for (const cfg of judgeChain) {
        for (let attempt = 0; attempt < 2 && !verdict; attempt += 1) {
          try {
            const raw = await withTimeout(
              chat(
                {
                  messages: [
                    { role: 'system', content: JUDGE_SYSTEM_PROMPT },
                    { role: 'user', content: buildJudgeUserPrompt(task.task, answer) },
                  ],
                  tools: [],
                },
                cfg,
              ),
              90_000,
              `${task.id}/judge`,
            );
            verdict = parseVerdict(raw.text);
            if (!verdict) judgeError = 'şema hatası';
          } catch (error) {
            judgeError = error instanceof Error ? error.message.slice(0, 120) : String(error);
            break; // 429/hata: aynı modeli tekrar denemek yerine zincirdeki yedeğe geç
          }
        }
        if (verdict) break;
      }
      if (verdict) {
        grader = {
          pass: verdict.score >= JUDGE_PASS_SCORE,
          detail: `judge: ${verdict.score}/10 — ${verdict.gerekce}${verdict.eksikler.length ? ` | eksikler: ${verdict.eksikler.join('; ')}` : ''}`,
          needsJudge: false,
        };
        results.push({
          id: task.id, level: task.level, task: task.task, pass: grader.pass, detail: grader.detail,
          turns, usd, judgeScore: verdict.score, judgeGerekce: verdict.gerekce, ms: Date.now() - started,
        });
        console.error(`[${task.id}] ${grader.pass ? 'PASS' : 'FAIL'} (judge ${verdict.score}/10)`);
        continue;
      }
      grader = { pass: false, detail: `judge hatası (${judgeError.slice(0, 80)})`, needsJudge: false };
    }

    results.push({ id: task.id, level: task.level, task: task.task, pass: grader.pass, detail: grader.detail, turns, usd, ms: Date.now() - started });
    console.error(`[${task.id}] ${grader.pass ? 'PASS' : 'FAIL'} — ${grader.detail.slice(0, 80)}`);
  }

  // ---- rapor
  const passed = results.filter((r) => r.pass).length;
  const totalUsd = results.reduce((s, r) => s + r.usd, 0);
  const totalTurns = results.reduce((s, r) => s + r.turns, 0);
  const passedRows = results.map((r) => `| ${r.id} | ${r.level} | ${r.pass ? 'PASS' : 'FAIL'} | ${r.detail.slice(0, 90)} | ${r.turns} | $${r.usd.toFixed(4)} |`);

  const report = [
    `# Eval raporu (${mode}, ${stamp})`,
    '',
    `**Pass-rate: ${passed}/${results.length} (${((passed / results.length) * 100).toFixed(0)}%) · Toplam maliyet: $${totalUsd.toFixed(4)} · Toplam tur: ${totalTurns} · Süre: ${((Date.now() - startedAll) / 1000).toFixed(0)} s · Ajan modeli: ${agentConfig.model}**`,
    '',
    '| Görev | Seviye | Sonuç | Detay | Tur | Maliyet |',
    '|---|---|---|---|---|---|',
    ...passedRows,
  ].join('\n');

  await writeFile(path.join(OUT_DIR, 'results.json'), JSON.stringify({ mode, stamp, agentModel: agentConfig.model, results, totals: { passed, total: results.length, usd: totalUsd, turns: totalTurns } }, null, 2));
  await writeFile(path.join(OUT_DIR, 'rapor.md'), report);
  await appendFile(path.join(OUT_DIR, 'history.jsonl'), JSON.stringify({ stamp, mode, passRate: `${passed}/${results.length}`, usd: totalUsd }) + '\n');

  console.log(`\n--- eval özeti (${mode}) ---`);
  console.log(`pass-rate: ${passed}/${results.length} · maliyet: $${totalUsd.toFixed(4)} · tur: ${totalTurns} · süre: ${((Date.now() - startedAll) / 1000).toFixed(0)} s`);
  console.log(`rapor: evalset/results/rapor.md`);
  process.exitCode = passed === results.length ? 0 : 1;
}

main().catch((error: unknown) => {
  console.error(`hata: ${error instanceof Error ? error.stack : String(error)}`);
  process.exitCode = 1;
});
