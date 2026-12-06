/**
 * gate.ts — SPINE (ajan yazdı, kullanıcı finalde inceleyecek; WORKFLOW 5. adım).
 *
 * Görev 6: regresyon kapısı. Son eval koşumunun pass-rate'i eşiğin altındaysa
 * non-zero exit — pre-commit/CI bu komutu çalıştırır ve bozuk değişikliği durdurur.
 *
 * Kullanım: npm run gate            → smoke eşiği (%80)
 *           npm run gate -- 0.9     → eşik override
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';

const SMOKE_THRESHOLD = 0.8;

async function main(): Promise<void> {
  const arg = process.argv.slice(2).find((a) => /^\d*\.?\d+$/.test(a));
  const threshold = arg ? Number(arg) : SMOKE_THRESHOLD;

  const results = JSON.parse(
    await readFile(new URL('../logs/results.json', import.meta.url), 'utf8'),
  ) as { mode: string; totals: { passed: number; total: number } };

  const rate = results.totals.total === 0 ? 0 : results.totals.passed / results.totals.total;
  const passed = rate >= threshold;

  console.log(`kapı: ${results.mode} koşumu — pass-rate ${(rate * 100).toFixed(0)}% (${results.totals.passed}/${results.totals.total}), eşik ${(threshold * 100).toFixed(0)}%`);
  console.log(passed ? 'GEÇTİ — değişiklik kabul' : 'DURDURULDU — pass-rate eşiğin altında, commit gitmesin');
  process.exitCode = passed ? 0 : 1;
}

main().catch((error: unknown) => {
  console.error(`hata: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
