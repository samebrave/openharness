/**
 * log.ts — BENİM (iskelet). Her turu JSONL olarak diske yazar.
 * Amaç: "kaç tur, kaç token, hangi araç" sorusunu tahminle değil dosyadan cevaplamak.
 */

import { appendFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

export type TurnRecord = {
  turn: number;
  model: string;
  toolName?: string;
  toolArgsPreview?: string;
  inputTokens: number;
  outputTokens: number;
  usd: number;
  ms: number;
  stopReason: string;
  /** Provider usage raporlamadıysa true: maliyet sabit varsayımla sayıldı. */
  usageMissing?: boolean;
};

const LOG_DIR = path.resolve('logs');

export function newRunId(): string {
  return randomUUID().slice(0, 8);
}

export async function appendTurn(runId: string, record: TurnRecord): Promise<void> {
  await mkdir(LOG_DIR, { recursive: true });
  await appendFile(path.join(LOG_DIR, `${runId}.jsonl`), `${JSON.stringify(record)}\n`, 'utf8');
}

/** Basit maliyet tahmini: fiyatları kendi modelin için .env yerine burada güncelle. */
export function estimateUsd(inputTokens: number, outputTokens: number): number {
  const inPerM = Number(process.env.PRICE_IN_PER_M ?? 0);
  const outPerM = Number(process.env.PRICE_OUT_PER_M ?? 0);
  return (inputTokens / 1_000_000) * inPerM + (outputTokens / 1_000_000) * outPerM;
}
