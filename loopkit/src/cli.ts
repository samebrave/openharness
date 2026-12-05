/**
 * cli.ts — BENİM (iskelet). Giriş noktası: argümanı alır, ajanı çalıştırır, sonucu yazar.
 *
 * Beklediği sözleşme (loop.ts'te sen yazacaksın):
 *   runTask(task: string, config: Config, runId: string): Promise<TaskResult>
 *   TaskResult = { text: string; turns: number; usd: number; stoppedBecause: string }
 *
 * Kullanım: npm run dev -- "repo kökünde TODO'ları bul ve rapora yaz"
 */

import { loadConfig } from './env.ts';
import { newRunId } from './log.ts';

async function main(): Promise<void> {
  const task = process.argv.slice(2).join(' ').trim();
  if (!task) {
    console.error('Kullanım: npm run dev -- "<görev>"');
    process.exitCode = 1;
    return;
  }

  const config = loadConfig();
  const runId = newRunId();

  console.error(`[${runId}] ${config.provider}/${config.model} · tur≤${config.maxTurns} · bütçe≤$${config.maxUsdPerRun}`);

  const { runTask } = await import('./loop.ts');
  const result = await runTask(task, config, runId);

  console.log('\n--- sonuç ---');
  console.log(result.text);
  console.error(
    `\n[${runId}] tur=${result.turns} maliyet=$${result.usd.toFixed(4)} durdu="${result.stoppedBecause}" log=logs/${runId}.jsonl`,
  );
}

await main();
