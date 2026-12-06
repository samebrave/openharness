/**
 * orchestrator.ts — paralel uzman havuzu (aşama 4, görev 3).
 *
 * Hata izolasyonu: biri patlarsa diğerleri tamamlanır; hatalar raporda
 * "eksik kapsam" olarak taşınır. Her uzmanın kendi zaman aşımı var.
 */
import { runExpert } from './expert.ts';
import type { Config } from '../../loopkit/src/types.ts';
import type { Result } from './contract.ts';

export type CrewSonucu = {
  sonuclar: Result[];
  /** Patlayan uzmanlar: rol + hata mesajı. Rapor "eksik kapsam" notu taşır. */
  hatalar: { rol: string; hata: string }[];
  sureMs: number;
};

const UZMAN_TIMEOUT_MS = 120_000;

/** Tek uzmanı zaman aşımıyla çalıştırır. */
async function zamanAsimli<T>(is: Promise<T>, ms: number, rol: string): Promise<T> {
  return Promise.race([
    is,
    new Promise<never>((_, reddet) =>
      setTimeout(() => reddet(new Error(`uzman ${rol} zaman aşımı (${ms / 1000} s)`)), ms),
    ),
  ]);
}

/** 3 uzmanı paralel çalıştırır; hata izolasyonlu — biri patlarsa diğerleri döner. */
export async function runCrew(
  roller: ('guvenlik' | 'performans' | 'api-uyum')[],
  dosyalar: { yol: string; icerik: string }[],
  config: Config,
  subtaskId: string,
  /** Rol bazlı model override'u (katmanlama / test için). */
  configOverrides?: Partial<Record<'guvenlik' | 'performans' | 'api-uyum', Config>>,
): Promise<CrewSonucu> {
  const baslangic = Date.now();

  const cözümler = await Promise.allSettled(
    roller.map((rol) =>
      zamanAsimli(
        runExpert({ subtaskId, rol, dosyalar, config: configOverrides?.[rol] ?? config }),
        UZMAN_TIMEOUT_MS,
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
