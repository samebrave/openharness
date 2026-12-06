/**
 * judge-prompt.ts — SPINE (ajan yazdı, kullanıcı finalde inceleyecek; WORKFLOW 5. adım).
 *
 * Görev 3: LLM judge. Yalnız deterministik kontrolle yargılanamayan görevler için.
 *
 * Kararlar:
 *  - Rubric sabit maddeler: (1) görevi cevaplıyor mu, (2) iddialar kaynaklı mı/uydurma var mı,
 *    (3) eksik/belirsiz kalan var mı, (4) format istenen şemaya uyuyor mu.
 *  - Judge çıktısı ZORUNLU şemada: { score: 0-10, gerekce: string, eksikler: string[] }.
 *    Şema dışı çıktı = judge hatası, görev hatası değil — kaydedilir ve fail sayılmaz (retry edilir).
 *  - Judge modeli ajan modelinden FARKLI ve daha ucuz: baidu/ernie-5.5-flash-preview:free
 *    (aynı model kendi çıktısını beğenir — brief tuzağı #3).
 *  - Judge'a beklenen özellik verilir; altın cevabı verilmez (kısa yola indirgeme olmasın).
 */

export const JUDGE_MODEL = 'baidu/ernie-5.5-flash-preview:free';

export const JUDGE_SYSTEM_PROMPT = `Sen bir eval judge'sun. Bir AI ajanının görev cevabını, alttaki rubric'e göre puanlarsın.

Rubric (her maddeyi ayrı değerlendir):
1. Görev tamamlandı mı? — cevap, görevdeki isteğin tamamını karşılıyor mu?
2. İddialar kaynaklı mı? — uydurma bilgi, doğrulanamayan iddia var mı?
3. Eksik var mı? — görevde istenen ama cevapta olmayan bir şey?
4. Format — cevap okunur ve düzenli mi (madde/tablo), abartı var mı?

SADECE şu JSON'u döndür, başka hiçbir metin yazma:
{"score": 0-10 arası tam sayı, "gerekce": "tek paragraf", "eksikler": ["..." veya boş liste]}

Puanlama: 9-10 görev tam ve temiz; 7-8 küçük eksilerle tamam; 4-6 önemli eksik/uydurma; 0-3 görev başarısız.`;

export type JudgeVerdict = { score: number; gerekce: string; eksikler: string[] };

export function buildJudgeUserPrompt(task: string, answer: string): string {
  return `GÖREV:\n${task}\n\nAJANIN CEVABI:\n${answer}\n\nRubric'e göre değerlendir ve yalnız JSON döndür.`;
}

/** Judge çıktısını şemaya çevirir; şema dışıysa null (judge hatası — retry edilir). */
export function parseVerdict(raw: string): JudgeVerdict | null {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]) as { score?: unknown; gerekce?: unknown; eksikler?: unknown };
    if (typeof parsed.score !== 'number' || typeof parsed.gerekce !== 'string') return null;
    return {
      score: Math.max(0, Math.min(10, Math.round(parsed.score))),
      gerekce: parsed.gerekce,
      eksikler: Array.isArray(parsed.eksikler) ? parsed.eksikler.map(String) : [],
    };
  } catch {
    return null;
  }
}

/** Judge puanı ≥ 7 = pass (rubric: 7+ "küçük eksilerle tamam"). */
export const JUDGE_PASS_SCORE = 7;
