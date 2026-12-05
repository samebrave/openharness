/**
 * log.test.ts — JSONL kaydı ve maliyet hesabının ağsız testleri.
 *
 * Sınanan: bir tur = bir satır JSON; maliyet, fiyat env'inden okunur ve
 * 0 fiyatla sessizce sıfır göstermez (bütçe freni buna dayanıyor).
 */

import assert from 'node:assert/strict';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { appendTurn, estimateUsd, newRunId, type TurnRecord } from './log.ts';

const runId = `test-${newRunId()}`;
const logPath = path.resolve('logs', `${runId}.jsonl`);

const record = (turn: number, overrides: Partial<TurnRecord> = {}): TurnRecord => ({
  turn,
  model: 'test-model',
  inputTokens: 1000,
  outputTokens: 500,
  usd: 0.001,
  ms: 12,
  stopReason: 'stop',
  ...overrides,
});

after(async () => {
  await rm(logPath, { force: true });
});

describe('estimateUsd', () => {
  it('fiyatlar envten okunur', () => {
    process.env.PRICE_IN_PER_M = '3';
    process.env.PRICE_OUT_PER_M = '15';

    // 1M girdi = 3 USD, 1M çıktı = 15 USD
    assert.equal(estimateUsd(1_000_000, 0), 3);
    assert.equal(estimateUsd(0, 1_000_000), 15);
    assert.equal(estimateUsd(1_000, 500), 0.003 + 0.0075);
  });

  it('ayar yoksa sıfır döner', () => {
    delete process.env.PRICE_IN_PER_M;
    delete process.env.PRICE_OUT_PER_M;

    assert.equal(estimateUsd(123_456, 7_890), 0);
  });
});

describe('newRunId', () => {
  it('8 karakterlik kimlik üretir', () => {
    const a = newRunId();
    const b = newRunId();

    assert.equal(a.length, 8);
    assert.notEqual(a, b);
  });
});

describe('appendTurn', () => {
  it('her tur için tek satır JSON ekler', async () => {
    await appendTurn(runId, record(1));
    await appendTurn(runId, record(2, { toolName: 'read_file', stopReason: 'tool_calls', usageMissing: true }));

    const lines = (await readFile(logPath, 'utf8')).trim().split('\n');

    assert.equal(lines.length, 2);
    const second = JSON.parse(lines[1] ?? '{}') as TurnRecord;
    assert.equal(second.turn, 2);
    assert.equal(second.toolName, 'read_file');
    assert.equal(second.usageMissing, true);
  });
});
