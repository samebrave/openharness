/**
 * memory.ts — kalıcı hafıza (aşama 6, görev 3).
 * Görülen kayıtlar içerik hash'iyle saklanır; aynı içerik ikinci kez işlenmez.
 * Açılan bulgular ve kararlar kayıtlı: ikinci çalıştırma 0 yeni bulgu üretir.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

export type Kayit = {
  hash: string;
  ilkGorulme: string;
  karara: string[]; // o kayıttan üretilen bulgu id'leri
};

export type Hafiza = {
  kayitlar: Record<string, Kayit>;
  toplamCalistirma: number;
};

export function hashEt(metin: string): string {
  return createHash('sha256').update(metin).digest('hex').slice(0, 16);
}

export function yukle(yol: string): Hafiza {
  if (!existsSync(yol)) return { kayitlar: {}, toplamCalistirma: 0 };
  return JSON.parse(readFileSync(yol, 'utf8')) as Hafiza;
}

export function kaydet(yol: string, hafiza: Hafiza): void {
  mkdirSync(new URL('.', `file://${yol}`).pathname, { recursive: true });
  writeFileSync(yol, JSON.stringify(hafiza, null, 1));
}

/**
 * Yeni/değişen kayıtları döndürür; görülenler hafızaya işlenir.
 * Dönüş: yeni (ilk görülme) + degisen (hash aynı, içerik farklı olanlar ayrı anahtar taşır)
 */
export function yeniKayitlar(
  hafiza: Hafiza,
  adaylar: { yol: string; icerik: string }[],
): { yeni: { yol: string; icerik: string; hash: string }[] } {
  const yeni: { yol: string; icerik: string; hash: string }[] = [];
  for (const a of adaylar) {
    const hash = hashEt(a.icerik);
    if (hafiza.kayitlar[hash]) continue; // aynı içerik: işlenmedi
    yeni.push({ ...a, hash });
  }
  return { yeni };
}

/** İşlenen kaydı hafızaya işle. */
export function isle(hafiza: Hafiza, hash: string, bulguIdleri: string[]): void {
  hafiza.kayitlar[hash] = { hash, ilkGorulme: new Date().toISOString(), karara: bulguIdleri };
}
