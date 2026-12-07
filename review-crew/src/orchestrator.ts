/**
 * orchestrator.ts — paralel uzman havuzu.
 *
 * Hata izolasyonu: biri patlarsa diğerleri tamamlanır; hatalar raporda
 * "eksik kapsam" olarak taşınır. Her uzmanın kendi zaman aşımı var.
 */
import { runExpert } from './expert.ts';
import type { Config } from '../../loopkit/src/env.ts';
import type { Result } from './contract.ts';

export type CrewSonucu = {
  sonuclar: Result[];
  /** Patlayan uzmanlar: rol + hata mesajı. Rapor "eksik kapsam" notu taşır. */
  hatalar: { rol: string; hata: string }[];
  sureMs: number;
};

const UZMAN_TIMEOUT_MS = 120_000;

/** Tek uzmanı zaman aşımıyla çalıştırır; timer çözümlenince temizlenir (sızıntı yok). */
async function zamanAsimli<T>(is: Promise<T>, ms: number, rol: string): Promise<T> {
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      is,
      new Promise<never>((_, reddet) => {
        zamanlayici = setTimeout(() => reddet(new Error(`uzman ${rol} zaman aşımı (${ms / 1000} s)`)), ms);
      }),
    ]);
  } finally {
    if (zamanlayici) clearTimeout(zamanlayici);
  }
}

/**
 * 3 uzmanı paralel çalıştırır; hata izolasyonlu — biri patlarsa diğerleri döner.
 * `calistir` ve `timeoutMs` test enjeksiyonu içindir (varsayılan: gerçek uzman).
 */
export async function runCrew(
  roller: ('guvenlik' | 'performans' | 'api-uyum')[],
  dosyalar: { yol: string; icerik: string }[],
  config: Config,
  subtaskId: string,
  /** Rol bazlı model override'u (katmanlama / test için). */
  configOverrides?: Partial<Record<'guvenlik' | 'performans' | 'api-uyum', Config>>,
  calistir: (istek: Parameters<typeof runExpert>[0]) => Promise<Result> = runExpert,
  timeoutMs: number = UZMAN_TIMEOUT_MS,
): Promise<CrewSonucu> {
  const baslangic = Date.now();

  const cözümler = await Promise.allSettled(
    roller.map((rol) =>
      zamanAsimli(
        calistir({ subtaskId, rol, dosyalar, config: configOverrides?.[rol] ?? config }),
        timeoutMs,
        rol,
      ),
    ),
  );

  const sonuclar: Result[] = [];
  const hatalar: { rol: string; hata: string }[] = [];
  cözümler.forEach((cözüm, i) => {
    if (cözüm.status === 'fulfilled') sonuclar.push(cözüm.value);
    else hatalar.push({ rol: roller[i], hata: cözüm.reason instanceof Error ? cözüm.reason.message : String(cözüm.reason) });
  });

  return { sonuclar, hatalar, sureMs: Date.now() - baslangic };
}
