/**
 * synthesize.ts — sentezci.
 *
 * Sentezci YENİ KOD OKUMAZ: yalnız uzman Result'larındaki bulgu metinlerini
 * görür. Tekrarlar programatik olarak ele alınır (aynı dosya+satır), çelişkiler
 * sentezciye işaretlettirilir, çıktı önem sırasına dizilir.
 */
import { chat } from '../../loopkit/src/provider.ts';
import type { Config } from '../../loopkit/src/env.ts';
import type { Result } from './contract.ts';

/**
 * Aynı dosya+satır tekrarlarını tek maddeye indir; aynı yerde FARKLI yargı
 * varsa sessizce düşürme — maddeye çelişki etiketi ekle (brief: çelişkiyi işaretle).
 */
export function tekrarEle(sonuclar: Result[]): Result[] {
  const ilkBulgu = new Map<string, { ilk: Result['bulgular'][number]; gosterilen: Result['bulgular'][number]; roller: Set<string> }>();
  for (const s of sonuclar) {
    for (const b of s.bulgular) {
      const anahtar = `${b.dosya}:${b.satir}`;
      const mevcut = ilkBulgu.get(anahtar);
      if (!mevcut) {
        ilkBulgu.set(anahtar, { ilk: b, gosterilen: b, roller: new Set([s.rol]) });
      } else {
        mevcut.roller.add(s.rol);
        if (b.baslik !== mevcut.gosterilen.baslik && !mevcut.gosterilen.aciklama.includes('çelişki:')) {
          // çelişkili bulgu YENİ nesneye taşınır; `ilk` referansı eşleştirmede kullanılır,
          // böylece etiketlenen bulgu sessizce düşmez
          mevcut.gosterilen = {
            ...mevcut.gosterilen,
            aciklama: `${mevcut.gosterilen.aciklama} [çelişki: ${s.rol} uzmanı farklı değerlendiriyor: "${b.baslik}"]`,
          };
        }
      }
    }
  }
  return sonuclar.map((s) => ({
    ...s,
    bulgular: s.bulgular
      .map((b) => {
        const girdi = ilkBulgu.get(`${b.dosya}:${b.satir}`);
        return girdi && girdi.ilk === b ? girdi.gosterilen : null;
      })
      .filter((b): b is Result['bulgular'][number] => b !== null),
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
