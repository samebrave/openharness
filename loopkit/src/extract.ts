/**
 * extract.ts — metinden JSON çıkarımının TEK kaynağı.
 * Model cevapları Markdown içine sarabilir; ilk {...} bloğu alınır, parse
 * edilemezse null döner (çağıran karar verir). 4 kopya buraya indirildi.
 */
export function metindenJson<T>(metin: string): T | null {
  const eslesme = metin.match(/\{[\s\S]*\}/);
  if (!eslesme) return null;
  try {
    return JSON.parse(eslesme[0]) as T;
  } catch {
    return null;
  }
}
