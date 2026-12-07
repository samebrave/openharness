/**
 * answer.ts — SPINE (ajan yazdı, kullanıcı finalde inceleyecek; WORKFLOW 5. adım).
 *
 * Görev 3: citation zorunluluğu.
 *
 * Kararlar:
 *  - Etiket modelin işi olmaktan çıkıp kodun işi olur: cevaptaki her `[dosya > başlık]`
 *    etiketi, retrieval'ın döndürdüğü parça kimliklerine karşı kodla doğrulanır.
 *  - Geçersiz etiket varsa cevap atılmaz, TEK düzeltme turu yapılır: model hangi etiketlerin
 *    parçalarda bulunamadığını görür. İkinci turda da geçersiz etiket varsa cevap geçersiz sayılır —
 *    çağıran karar verir (bizim kuralımız: geçersiz cevap = yetersiz bağlam muadili, kaydedilir).
 *  - Eşleştirme toleranslı: büyük/küçük harf, boşluk ve sonundaki "…" kısaltması affedilir.
 *    Tolerans "etiketi bağlamda ARA" yeterince darsa güvenli; uydurma dosya adı yine de yakalanır.
 *  - chat bağımlılığı enjekte edilir: test ağsız koşar (loopkit'teki LoopDeps deseninin aynısı).
 */

import type { ChatResponse, Message } from '../../loopkit/src/types.ts';
import type { Chunk } from './retrieval.ts';
import { extractCitations } from './citation.ts';

export type CitationCheck = {
  citations: string[];
  invalid: string[];
  valid: boolean;
};

/**
 * Eşleştirme için normalize: noktalama-kör. Modelin tipografi varyantları (– — ‑ 【】
 * ' vb.) sonsuz sayıda olabildiği için tek tek kapsamak yerine, harf/rakam/boşluk
 * dışındaki her şeyi yok sayar — karşılaştırma yalnız içerik üzerinde yapılır.
 */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Modelin cevabı gerçekten "bilmiyorum" mu? (görev 6'nın davranış ölçeri) */
export function isInsufficient(answer: string): boolean {
  // "İ".toLowerCase() Türkçe'de "i̇" (i + birleşik nokta) üretir; noktayı sil.
  return answer.toLowerCase().replace(/\u0307/g, '').includes('yetersiz bağlam');
}

/**
 * Modelin tipografik varyasyonları: 【】 parantezleri ve uzun/em tire (–, —).
 * Bunlar biçim farkıdır, uydurma değil — doğrulamadan önce normalize edilir.
 */
function canonicalizeTags(text: string): string {
  return text.replace(/【/g, '[').replace(/】/g, ']').replace(/[–—]/g, '-');
}

/** Cevaptaki [dosya > başlık] etiketlerini retrieval parça kimliklerine karşı doğrular. */
export function validateCitations(answer: string, allowed: Chunk[]): CitationCheck {
  const citations = extractCitations(canonicalizeTags(answer));
  if (citations.length === 0) return { citations, invalid: [], valid: false };

  const invalid = citations.filter((cite) => {
    const [file, heading = ''] = cite.slice(1, -1).split('>').map(normalize);
    return !allowed.some((chunk) => {
      const fileOk = normalize(chunk.file).includes(file) || file.includes(normalize(chunk.file));
      const headingOk = heading === '' || normalize(chunk.heading).includes(heading) || heading.includes(normalize(chunk.heading));
      return fileOk && headingOk;
    });
  });

  return { citations, invalid, valid: invalid.length === 0 };
}

export type ChatFn = (request: { messages: Message[] }, config: unknown) => Promise<ChatResponse>;

export type AnswerResult = {
  text: string;
  check: CitationCheck;
  retries: number;
  /** En az bir düzeltme turu yapıldıysa ve sonunda hâlâ geçersiz etiket kaldıysa true. */
  unresolvable: boolean;
  /** Tüm çağrıların toplamı (düzeltme turu dahil) — maliyet ölçümü bununla. */
  usage: { inputTokens: number; outputTokens: number };
};

/**
 * Soruyu retrieval parçalarıyla yanıtlar; citation zorunluluğunu kodla uygular.
 * `chat` enjekte edilir: gerçek koşuda loopkit provider'ı, testte sahte cevap.
 */
export async function answerWithCitations(args: {
  question: string;
  context: string;
  allowed: Chunk[];
  config: unknown;
  chat: ChatFn;
  systemPrompt: string;
}): Promise<AnswerResult> {
  const { question, context, allowed, config, chat, systemPrompt } = args;

  const messages: Message[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `KAYNAK PARÇALAR:\n\n${context}\n\n===== SORU: ${question}` },
  ];

  let response = await chat({ messages }, config);
  let check = validateCitations(response.text, allowed);
  let retries = 0;
  const usage = { inputTokens: response.usage.inputTokens, outputTokens: response.usage.outputTokens };

  // Zorunluluk iki yönlü: (1) etiket VAR ama uydurma, (2) etiket TAMAMEN YOK
  // (ve "yetersiz bağlam" demiyor — bilmiyorum diyen cevaba etiket dayatılmaz).
  const needsFix = !check.valid && (check.invalid.length > 0 || (check.citations.length === 0 && !isInsufficient(response.text)));

  if (needsFix) {
    retries += 1;
    messages.push({ role: 'assistant', content: response.text, toolCalls: [] });
    messages.push({
      role: 'user',
      content: check.invalid.length > 0
        ? `Şu etiketler verdiğin parçalarda yok: ${check.invalid.join(', ')}. Cevabı yalnız verilen parçalarda geçen etiketlerle yeniden yaz; uygun parça yoksa o iddiayı çıkar veya "yetersiz bağlam" yaz.`
        : `Cevabında kaynak etiketi yok. Her iddianın yanına [dosya-adı > bölüm] biçiminde etiket ekle; bağlamda karşılığı yoksa "yetersiz bağlam" yaz.`,
    });
    response = await chat({ messages }, config);
    usage.inputTokens += response.usage.inputTokens;
    usage.outputTokens += response.usage.outputTokens;
    check = validateCitations(response.text, allowed);
  }

  return {
    text: response.text,
    check,
    retries,
    unresolvable: !check.valid && check.citations.length > 0,
    usage,
  };
}
