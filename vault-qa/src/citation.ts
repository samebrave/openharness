/**
 * citation.ts — [dosya > başlık] etiket çıkarımının TEK kaynağı.
 * Regex'in 3 kopyası (naif, answer, retrieve-run) buraya indirildi.
 */
export const CITATION_REGEX = /\[([^\]\[]+)>([^\]\[]*)\]/g;

/** Cevaptaki kaynak etiketlerini (birebir metin) döndürür. */
export function extractCitations(text: string): string[] {
  return [...text.matchAll(CITATION_REGEX)].map((m) => m[0]);
}
