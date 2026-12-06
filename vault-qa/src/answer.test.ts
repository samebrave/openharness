/**
 * answer.test.ts — görev 3 testleri (test iskeleti ajan-devredilebilir).
 *
 * Ağ yok: chat sahte; validateCitations saf fonksiyon.
 * Kapsam: geçerli etiket, uydurma dosya, uydurma başlık, kısaltma toleransı,
 * düzeltme turunun çalışması, ikinci turda da geçersizse unresolvable.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateCitations, answerWithCitations, isInsufficient, type ChatFn } from './answer.ts';
import type { Chunk } from './retrieval.ts';
import type { ChatResponse, Message } from '../../loopkit/src/types.ts';

const ALLOWED: Chunk[] = [
  {
    id: 'intro to skills > 01 - skill nedir > Tanım',
    course: 'intro to skills',
    file: '01 - skill nedir',
    heading: 'Tanım',
    text: 'Skill, modelin davranışını genişleten talimat paketidir.',
    tokens: [],
  },
  {
    id: 'intro to skills > 02 - hooklar > Hook nedir',
    course: 'intro to skills',
    file: '02 - hooklar',
    heading: 'Hook nedir',
    text: 'Hook, yaşam döngüsü olaylarına bağlanan betiktir.',
    tokens: [],
  },
];

function fakeChat(responses: string[]): ChatFn {
  let call = 0;
  return async (): Promise<ChatResponse> => {
    const text = responses[Math.min(call, responses.length - 1)];
    call += 1;
    return { text, toolCalls: [], usage: { inputTokens: 100, outputTokens: 50 }, stopReason: 'stop' };
  };
}

describe('validateCitations', () => {
  it('parçada var olan etiket geçerlidir', () => {
    const check = validateCitations('Skill talimat paketidir [01 - skill nedir > Tanım].', ALLOWED);
    assert.equal(check.valid, true);
    assert.deepEqual(check.invalid, []);
  });

  it('uydurma dosya adı geçersizdir', () => {
    const check = validateCitations('Yok böyle bir şey [yok-boyle-dosya > Tanım].', ALLOWED);
    assert.equal(check.valid, false);
    assert.deepEqual(check.invalid, ['[yok-boyle-dosya > Tanım]']);
  });

  it('dosya doğru başlık uydurma ise geçersizdir', () => {
    const check = validateCitations('Karışık [01 - skill nedir > Olmayan Başlık].', ALLOWED);
    assert.equal(check.valid, false);
  });

  it('büyük/küçük harf ve … kısaltması toleranslıdır', () => {
    const check = validateCitations('Kaynak: [01 - Skill Nedir > Tan…].', ALLOWED);
    assert.equal(check.valid, true);
  });

  it('hiç etiket yoksa geçerli sayılmaz (kaynaksız cevap)', () => {
    const check = validateCitations('Etiket koymadım.', ALLOWED);
    assert.equal(check.valid, false);
    assert.deepEqual(check.citations, []);
  });
});

describe('answerWithCitations', () => {
  const context = '===== PARÇA: [01 - skill nedir > Tanım] =====\nSkill talimat paketidir.';
  const args = { question: 'skill nedir?', context, allowed: ALLOWED, config: {}, systemPrompt: 'sp' };

  it('ilk cevap uydurma etiketliyse düzeltme turu çalışır ve temiz cevap döner', async () => {
    const chat = fakeChat([
      'Skill x là [uydurma-dosya > Yok].',
      'Skill talimat paketidir [01 - skill nedir > Tanım].',
    ]);
    const result = await answerWithCitations({ ...args, chat });
    assert.equal(result.retries, 1);
    assert.equal(result.check.valid, true);
    assert.equal(result.unresolvable, false);
  });

  it('ikinci turda da geçersizse unresolvable=true olur', async () => {
    const chat = fakeChat(['[uydurma-dosya > Yok].', '[hâlâ-uydurma > Yok].']);
    const result = await answerWithCitations({ ...args, chat });
    assert.equal(result.retries, 1);
    assert.equal(result.unresolvable, true);
  });

  it('etiketsiz cevap düzeltme turuna girmez (yetersiz bağlam yolu)', async () => {
    let calls = 0;
    const chat: ChatFn = async () => {
      calls += 1;
      return { text: 'yetersiz bağlam', toolCalls: [], usage: { inputTokens: 10, outputTokens: 2 }, stopReason: 'stop' };
    };
    const result = await answerWithCitations({ ...args, chat });
    assert.equal(calls, 1);
    assert.equal(result.retries, 0);
    assert.equal(result.unresolvable, false);
    assert.equal(result.check.valid, false); // kaynaksız ama kasıtlı
  });
});

describe('isInsufficient — "bilmiyorum" davranışı (görev 6 kabulü: ≥3 test)', () => {
  it('"yetersiz bağlam" içeren cevabı yakalar', () => {
    assert.equal(isInsufficient('Bu konuda yetersiz bağlam var.'), true);
  });

  it('normal cevapları yanlış alarm saymaz', () => {
    assert.equal(isInsufficient('Skill talimat paketidir [01 - skill nedir > Tanım].'), false);
  });

  it('büyük/küçük harf duyarsızdır', () => {
    assert.equal(isInsufficient('YETERSİZ BAĞLAM'), true);
  });
});

describe('etiketsiz cevap zorunluluğu (simetrik enforce)', () => {
  const context = '===== PARÇA: [01 - skill nedir > Tanım] =====\nSkill talimat paketidir.';
  const args = { question: 'skill nedir?', context, allowed: ALLOWED, config: {}, systemPrompt: 'sp' };

  it('etiketsiz ama bilmiyorum olmayan cevaba düzeltme turu açar', async () => {
    const chat = fakeChat(['Skill talimat paketidir.', 'Skill talimat paketidir [01 - skill nedir > Tanım].']);
    const result = await answerWithCitations({ ...args, chat });
    assert.equal(result.retries, 1);
    assert.equal(result.check.valid, true);
  });

  it('bilmiyorum cevabına etiket dayatmaz (ikinci koşum dersi)', async () => {
    const chat = fakeChat(['yetersiz bağlam']);
    const result = await answerWithCitations({ ...args, chat });
    assert.equal(result.retries, 0);
  });
});
