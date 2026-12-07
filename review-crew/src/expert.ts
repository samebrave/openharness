/**
 * expert.ts — tek inceleyici uzman.
 *
 * Bağlam izolasyonu: uzman dosya sistemi görmez, yalnız orkestratörün
 * verdiği dosya içeriklerini görür. Çıktı ResultSchema ile doğrulanır;
 * şema dışıysa hata fırlatır (sessiz kabul yok).
 */
import { chat } from '../../loopkit/src/provider.ts';
import type { Config } from '../../loopkit/src/env.ts';
import type { Finding, Result } from './contract.ts';
import { validateResult } from './contract.ts';
import { metindenJson } from '../../loopkit/src/extract.ts';

export type UzmanIstegi = {
  subtaskId: string;
  rol: 'guvenlik' | 'performans' | 'api-uyum';
  /** Dosya yolu + içerik; uzman başka hiçbir şeye erişemez. */
  dosyalar: { yol: string; icerik: string }[];
  config: Config;
};

const ROL_TALIMATI: Record<UzmanIstegi['rol'], string> = {
  guvenlik: 'yetki kontrolü eksikliği, sabitlenmiş (hardcoded) secret, güvensiz IO, enjeksiyon riskleri',
  performans: 'ana threadde IO, gereksiz nesne üretimi, N+1 sorgu, bellek sızıntısı deseni',
  'api-uyum': 'public API yüzeyinin bozulması, imza değişiklikleri, geriye dönük uyumsuzluk',
};

const SISTEM_PROMPT = `Sen bir kod inceleyicisin. Yalnız sana verilen dosyaları incelersin; dışarıya dosya sistemi erişimin yok.
İlgi alanın: {alani}. Bu alanın DIŞINDAKİ kusurları raporlama.
Bulgu bulamazsan boş bulgular listesi döndür; uydurma.
Çıktı: SADECE şu JSON şeması, başka hiçbir metin yok:
{"guven": <0-1 arası özgüven sayısı>, "bulgular": [{"dosya": "...", "satir": <sayı>, "onem": "kritik|yuksek|orta|dusuk", "baslik": "...", "aciklama": "..."}]}`;

export async function runExpert(istek: UzmanIstegi): Promise<Result> {
  const { subtaskId, rol, dosyalar, config } = istek;

  const dosyaMetni = dosyalar.map((d) => `--- ${d.yol} ---\n${d.icerik}`).join('\n\n');
  const sistem = SISTEM_PROMPT.replace('{alani}', ROL_TALIMATI[rol]);

  const cevap = await chat(
    {
      messages: [
        { role: 'system', content: sistem },
        { role: 'user', content: `Rol: ${rol}. Şu dosyaları incele:\n\n${dosyaMetni}` },
      ],
      tools: [],
    },
    config,
  );

  const metin = cevap.text ?? '';
  const bulgular = (parseBulgular(metin) as Finding[]).map((b) => ({
    ...b,
    onem: normalizeOnem(b.onem),
  }));
  const dogrulanmis = validateResult({
    subtaskId,
    rol,
    bulgular,
    kullanilanToken: cevap.usage?.outputTokens ?? 0,
    guven: parseGuven(metin),
  });
  if (!dogrulanmis.sonuc) throw new Error(`uzman şema dışı çıktı: ${dogrulanmis.hata}`);
  return dogrulanmis.sonuc;
}

/** Model diakritikli yazabilir (yüksek/düşük) — enum'a normalize et. */
export function normalizeOnem(onem: string): Finding['onem'] {
  const kucuk = onem
    .toLocaleLowerCase('tr')
    .replaceAll('ü', 'u')
    .replaceAll('ş', 's')
    .replaceAll('ı', 'i')
    .replaceAll('ö', 'o')
    .replaceAll('ç', 'c')
    .replaceAll('ğ', 'g');
  return (['kritik', 'yuksek', 'orta', 'dusuk'] as const).includes(kucuk as Finding['onem'])
    ? (kucuk as Finding['onem'])
    : 'orta';
}

/** Model cevabındaki "guven": 0-1 alanı; yoksa ya da aralık dışıysa 0.5. */
export function parseGuven(metin: string): number {
  const eslesme = metin.match(/"guven"\s*:\s*([\d.]+)/);
  const guven = eslesme ? Number(eslesme[1]) : NaN;
  return Number.isFinite(guven) && guven >= 0 && guven <= 1 ? guven : 0.5;
}

/** Model metninden bulgular dizisini çıkarır; şema dışıysa boş liste (zod zaten doğrular). */
export function parseBulgular(metin: string): Finding[] {
  const cozumlu = metindenJson<{ bulgular?: Finding[] }>(metin);
  return Array.isArray(cozumlu?.bulgular) ? cozumlu.bulgular : [];
}
