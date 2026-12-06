/**
 * gate.ts — yan etki kapısı (aşama 6, görev 5).
 * Kapsam sözleşmesi kodla: tek izinli yazma hedefi reports/rapor.md.
 * Vault notlarına, git'e, issue/PR'a giden hiçbir yazma yolu yok — ajan
 * istese de bu fonksiyon reddeder.
 */
import { writeFileSync, mkdirSync } from 'node:fs';

export function raporYaz(istenenYol: string, icerik: string, kokYolu?: string): string {
  const normal = istenenYol.replace(/\\/g, '/');
  if (!normal.endsWith('reports/rapor.md')) {
    throw new Error(`yazma kapısı: yalnız reports/rapor.md izinli, istenen: ${istenenYol}`);
  }
  const kok = kokYolu ?? new URL('../', import.meta.url).pathname;
  mkdirSync(`${kok.replace(/\/$/, '')}/reports`, { recursive: true });
  const tam = `${kok.replace(/\/$/, '')}/reports/rapor.md`;
  writeFileSync(tam, icerik);
  return tam;
}
