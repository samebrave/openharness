/**
 * loop.test.ts — döngü mantığının ağsız testleri.
 *
 * Sahte chat / dispatch / appendTurn enjekte ediyoruz: döngünün kararlarını
 * (tur limiti, bütçe, araç hatası, usage yokluğu) gerçek API çağrısı olmadan sınarız.
 */

import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import type { Config } from './env.ts';
import type { TurnRecord } from './log.ts';
import { runTask, type LoopDeps } from './loop.ts';
import type { ChatResponse, Message, ToolDefinition } from './types.ts';

const config = (overrides: Partial<Config> = {}): Config => ({
  provider: 'openrouter',
  baseUrl: 'http://localhost:0',
  model: 'test-model',
  apiKey: 'test',
  maxTurns: 5,
  maxUsdPerRun: 1,
  maxOutputTokens: 256,
  fallbackUsdPerTurn: 0.02,
  ...overrides,
});

const toolCallTurn = (id: string, name = 'read_file'): ChatResponse => ({
  text: '',
  toolCalls: [{ id, name, argumentsJson: '{"path":"x"}' }],
  usage: { inputTokens: 100, outputTokens: 10 },
  stopReason: 'tool_calls',
});

const textTurn = (text: string): ChatResponse => ({
  text,
  toolCalls: [],
  usage: { inputTokens: 100, outputTokens: 10 },
  stopReason: 'stop',
});

/** Sahte chat: verilen cevapları sırayla döner, gelen mesajları kaydeder. */
function scriptedChat(responses: ChatResponse[]) {
  const seen: Message[][] = [];
  let index = 0;
  return {
    seen,
    fn: async (request: { messages: Message[]; tools: ToolDefinition[] }): Promise<ChatResponse> => {
      seen.push([...request.messages]);
      const response = responses[Math.min(index, responses.length - 1)];
      index += 1;
      if (!response) throw new Error('sahte chat: cevap yok');
      return response;
    },
  };
}

function fakeDeps(overrides: Partial<LoopDeps> = {}) {
  const records: TurnRecord[] = [];
  const calls: { name: string }[] = [];
  const deps: LoopDeps = {
    chat: async () => textTurn('bitti'),
    dispatch: async (call) => {
      calls.push({ name: call.name });
      return { ok: true, content: 'içerik' };
    },
    appendTurn: async (_runId, record) => {
      records.push(record);
    },
    ...overrides,
  };
  return { deps, records, calls };
}

beforeEach(() => {
  // Fiyatı bilerek çok küçük tut: tur/bütçe testleri kendi fiyatını kursun.
  process.env.PRICE_IN_PER_M = '0';
  process.env.PRICE_OUT_PER_M = '1';
});

describe('runTask', () => {
  it('model metin cevabı verince tek turda biter', async () => {
    const { deps, records } = fakeDeps({ chat: async () => textTurn('rapor hazır') });
    const result = await runTask('görev', config(), 'run1', deps);

    assert.equal(result.stoppedBecause, 'done');
    assert.equal(result.turns, 1);
    assert.equal(result.text, 'rapor hazır');
    assert.equal(records.length, 1);
  });

  it('tur limitinde durur ve limit aşılmaz', async () => {
    let chatCalls = 0;
    const { deps } = fakeDeps({
      chat: async () => {
        chatCalls += 1;
        return toolCallTurn(`call_${chatCalls}`);
      },
    });

    const result = await runTask('sonsuz görev', config({ maxTurns: 3 }), 'run2', deps);

    assert.equal(result.stoppedBecause, 'max_turns');
    assert.equal(chatCalls, 3, 'tur limiti kadar çağrı yapılmalı');
    assert.equal(result.turns, 3);
  });

  it('bütçe dolunca yeni çağrı yapmaz', async () => {
    // 10 çıktı token = 10 USD olacak şekilde pahalı fiyat kur.
    process.env.PRICE_OUT_PER_M = '1000000';
    let chatCalls = 0;
    const { deps } = fakeDeps({
      chat: async () => {
        chatCalls += 1;
        return toolCallTurn(`call_${chatCalls}`);
      },
    });

    // 1 tur = 10 çıktı token × 1 USD = 10 USD; limit 5 → ilk turdan sonra durmalı.
    const result = await runTask('pahalı görev', config({ maxTurns: 10, maxUsdPerRun: 5 }), 'run3', deps);

    assert.equal(result.stoppedBecause, 'budget');
    assert.equal(chatCalls, 1);
    assert.ok(result.usd >= 5);
  });

  it('araç hatasını modele metin olarak verir ve eşleşen id ile gönderir', async () => {
    const script = scriptedChat([toolCallTurn('call_9'), textTurn('tamam')]);
    const { deps } = fakeDeps({
      chat: script.fn,
      dispatch: async () => ({ ok: false, error: 'dosya yok: x' }),
    });

    await runTask('hata görevi', config(), 'run4', deps);

    const secondTurn = script.seen[1];
    assert.ok(secondTurn, 'ikinci tur çağrısı olmalı');
    const toolMessage = secondTurn.find((message) => message.role === 'tool');
    assert.ok(toolMessage, 'araç sonucu mesajı olmalı');
    assert.equal(toolMessage.role === 'tool' && toolMessage.toolCallId, 'call_9');
    assert.match(toolMessage.role === 'tool' ? toolMessage.content : '', /^hata: dosya yok/);
  });

  it('usage raporlanmazsa tur başına sabit maliyet sayar ve işaretler', async () => {
    const noUsage = (): ChatResponse => ({
      text: '',
      toolCalls: [{ id: 'c', name: 'read_file', argumentsJson: '{}' }],
      usage: { inputTokens: 0, outputTokens: 0 },
      stopReason: 'tool_calls',
    });
    const { deps, records } = fakeDeps({ chat: async () => noUsage() });

    const result = await runTask('usage yok', config({ maxTurns: 2, fallbackUsdPerTurn: 0.5 }), 'run5', deps);

    assert.equal(result.stoppedBecause, 'max_turns');
    assert.equal(result.usd, 1, 'iki tur × 0.5');
    assert.ok(records.every((record) => record.usageMissing === true));
  });

  it('model çağrısı patlarsa error olarak biter, çökmez', async () => {
    const { deps } = fakeDeps({ chat: async () => { throw new Error('HTTP 429'); } });

    const result = await runTask('kota', config(), 'run6', deps);

    assert.equal(result.stoppedBecause, 'error');
    assert.match(result.text, /HTTP 429/);
  });
});
