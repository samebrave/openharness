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
  const result = await runTask(task, config, runId, undefined, (delta) => {
    // Streaming: metin parçaları geldiği gibi stderr'a. Sonuç bloğunu bozmamak için oraya değil buraya.
    process.stderr.write(delta);
  });

  console.log('\n--- sonuç ---');
  // Model bazen araç çağrısından sonra metin dönmeden bitirir; boş satır "bir şey oldu" demek değil.
  console.log(result.text.trim() === '' ? '(model metin dönmedi; tur izleri logta)' : result.text);
  console.error(
    `\n[${runId}] tur=${result.turns} maliyet=$${result.usd.toFixed(4)} durdu="${result.stoppedBecause}" log=logs/${runId}.jsonl`,
  );
}

// Eksik env / geçersiz PROVIDER gibi kurulum hataları stack trace değil tek satır olmalı.
try {
  await main();
} catch (error) {
  console.error(`hata: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
