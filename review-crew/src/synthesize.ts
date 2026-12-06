/**
 * synthesize.ts — sentezci (aşama 4, görev 4).
 *
 * Sentezci YENİ KOD OKUMAZ: yalnız uzman Result'larındaki bulgu metinlerini
 * görür. Tekrarlar programatik olarak ele alınır (aynı dosya+satır), çelişkiler
 * sentezciye işaretlettirilir, çıktı önem sırasına dizilir.
 */
import { chat } from '../../loopkit/src/provider.ts';
import type { Config } from '../../loopkit/src/types.ts';
import type { Result } from './contract.ts';

/** Aynı dosya+satır tekrarlarını ele; önem en yüksek olanı (ilk gelen) tut. */
export function tekrarEle(sonuclar: Result[]): Result[] {
  const gorulen = new Set<string>();
  return sonuclar.map((s) => ({
    ...s,
    bulgular: s.bulgular.filter((b) => {
      const anahtar = `${b.dosya}:${b.satir}`;
      if (gorulen.has(anahtar)) return false;
      gorulen.add(anahtar);
      return true;
    }),
  }));
}

export type SentezCikti = { rapor: string; inputToken: number; outputToken: number };

export async function runSentezci(sonuclar: Result[], config: Config): Promise<SentezCikti> {
  const temiz = tekrarEle(sonuclar);

  const bulguMetni = temiz
    .map((s) => `## ${s.rol} uzmanı (güven ${s.guven})\n${s.bulgular.map((b) => `- ${b.dosya}:${b.satir} [${b.onem}] ${b.baslik} — ${b.aciklama}`).join('\n')}`)
    .join('\n\n');

  const cevap = await chat(
    {
      messages: [
        {
          role: 'system',
          content:
            'Sen bir sentezcisin. Sana kod verilmeyecek — yalnız üç inceleme uzmanının bulguları verilecek. ' +
            'Görevin: bulguları tek bir inceleme raporunda birleştirmek. Kurallar:\n' +
            '1. Tekrar eden bulguyu tek maddeye indir, hangi uzmanların bulduğunu parantezde belirt.\n' +
            '2. Uzmanlar çelişiyorsa çelişkiyi açıkça işaretle.\n' +
            '3. Maddeleri önem sırasına diz (kritik → yüksek → orta → düşük).\n' +
            '4. Her maddede dosya:satır referansı bırak; uydurma bulgu ekleme, kod okuma.',
        },
        { role: 'user', content: `Uzman bulguları:\n\n${bulguMetni}\n\nTek sayfalık inceleme raporu yaz.` },
      ],
      tools: [],
    },
    config,
  );

  return {
    rapor: cevap.text ?? '(sentezci boş döndü)',
    inputToken: cevap.usage?.inputTokens ?? 0,
    outputToken: cevap.usage?.outputTokens ?? 0,
  };
}
