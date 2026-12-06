/**
 * context.test.ts — görev 5 testleri: uzun sohbette bütçe taşmıyor (ağsız, saf).
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { estimateTokens, fitToBudget, type ContextPart } from './context.ts';

function makeChunk(id: string, score: number, bodyChars: number): ContextPart {
  return {
    role: 'user',
    kind: 'chunk',
    id,
    score,
    content: `===== PARÇA: [${id}] =====\n${'parça metni '.repeat(Math.ceil(bodyChars / 12))}`,
  };
}

function makeHistory(i: number, chars: number): ContextPart {
  return {
    role: i % 2 === 0 ? 'user' : 'assistant',
    kind: 'history',
    content: `geçmiş mesajı ${i}: ${'içerik '.repeat(Math.ceil(chars / 7))}`,
  };
}

describe('estimateTokens', () => {
  it('karakteri 4e böler, yukarı yuvarlar', () => {
    assert.equal(estimateTokens('abcd'.repeat(10)), 14); // 40 char → ceil(40/3)
    assert.equal(estimateTokens('abcde'), 2); // 5 char → ceil(5/3)
    assert.equal(estimateTokens(''), 0);
  });
});

describe('fitToBudget', () => {
  const system: ContextPart = { role: 'system', kind: 'system', content: 'sistem promptu' };
  const question: ContextPart = { role: 'user', kind: 'question', content: 'son soru: skill nedir?' };

  it('30 mesajlık sohbet: bütçe taşmaz, geçmiş eskiden düşer, parçalar ve son soru kalır', () => {
    const parts: ContextPart[] = [system, makeChunk('a > 01 > x', 5, 500), makeChunk('a > 02 > y', 4, 500), makeChunk('a > 03 > z', 3, 500), makeChunk('a > 04 > w', 2, 500), makeChunk('a > 05 > v', 1, 500)];
    for (let i = 0; i < 29; i += 1) parts.push(makeHistory(i, 300)); // ~29 × 75 tok
    parts.push(question);

    const result = fitToBudget(parts, 4000);

    assert.equal(result.overBudget, false);
    assert.ok(result.estimatedTokens <= 4000);
    // korunanlar
    assert.ok(result.parts.some((p) => p.kind === 'system'));
    assert.ok(result.parts.some((p) => p.kind === 'question'));
    assert.equal(result.parts.filter((p) => p.kind === 'chunk').length, 5);
    // düşenler sadece geçmiş
    assert.ok(result.dropped.every((p) => p.kind === 'history'));
  });

  it('geçmiş bitince en düşük skorlu parça gövdesi atılır, kimliği kalır', () => {
    const parts: ContextPart[] = [system, makeChunk('a > 01 > x', 9, 6000), makeChunk('a > 02 > y', 1, 6000), makeChunk('a > 03 > z', 5, 6000), question];

    const result = fitToBudget(parts, 1500);

    assert.equal(result.overBudget, false);
    assert.ok(result.estimatedTokens <= 1500);
    // üç parçanın kimliği de hâlâ yerinde
    const chunkParts = result.parts.filter((p) => p.kind === 'chunk');
    assert.equal(chunkParts.length, 3);
    // en düşük skorlu olanın gövdesi gitti
    const evicted = chunkParts.find((p) => p.id === 'a > 02 > y');
    assert.ok(evicted?.content.includes('dışında bırakıldı'));
    assert.ok(result.dropped.some((p) => p.id === 'a > 02 > y'));
  });

  it('atılacak hiçbir şey kalmazsa taşmayı hata fırlatmadan raporlar', () => {
    const result = fitToBudget([system, question], 5);
    assert.equal(result.overBudget, true);
    assert.ok(result.estimatedTokens > 5);
    assert.deepEqual(result.dropped, []);
  });

  it('bütçe yeterliyse hiçbir şey atılmaz', () => {
    const parts: ContextPart[] = [system, makeChunk('a > 01 > x', 1, 400), question];
    const result = fitToBudget(parts, 4000);
    assert.equal(result.overBudget, false);
    assert.deepEqual(result.dropped, []);
    assert.equal(result.parts.length, 3);
  });
});
