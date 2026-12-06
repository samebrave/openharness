/**
 * embed-experiment.ts — aşama 2 opsiyonel deneyi: embedding retrieval vs BM25.
 *
 * Gerekçe (ölçümlü): BM25 recall@5 %52 — kaçırmların nedeni diller arası uyuşmazlık
 * (Türkçe sorgu ↔ İngilizce not başlığı). Embedding anlamsal eşlemeyle bunu kapatır mı?
 *
 * Kurulum: Ollama + `nomic-embed-text` (lokal, $0). Mistral anahtarı boş olduğundan
 * embedding deneyi yerelde kuruldu — not: nomic İngilizce ağırlıklı modeldir; Türkçe
 * sorgularda semantik eşleme zayıf kalabilir. Deney tam da bunu ölçer.
 *
 * Kullanım: npm run embed  (embeddingler logs/embeddings.jsona cache edilir)
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { buildIndex, type Chunk } from './retrieval.ts';
import { LABELS } from './score.ts';

const VAULT_DIR = '/Users/sam/AI-Workspace/from anthropic';
const EMBED_URL = 'http://127.0.0.1:11434/v1/embeddings';
const EMBED_MODEL = 'nomic-embed-text';
const CACHE = path.resolve('logs/embeddings.json');
const TOP_K = 5;

async function embed(text: string): Promise<number[]> {
  const response = await fetch(EMBED_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: EMBED_MODEL, input: text.slice(0, 6000) }),
  });
  if (!response.ok) throw new Error(`embed hatası HTTP ${response.status}`);
  const data = (await response.json()) as { data: { embedding: number[] }[] };
  return data.data[0].embedding;
}

function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

async function main(): Promise<void> {
  const questions = JSON.parse(await readFile(new URL('../questions.json', import.meta.url), 'utf8')) as { q: string }[];

  console.error('indeks kuruluyor…');
  const chunks = await buildIndex(VAULT_DIR);

  await mkdir(path.dirname(CACHE), { recursive: true });
  let cache: Record<string, number[]> = {};
  try {
    cache = JSON.parse(await readFile(CACHE, 'utf8')) as Record<string, number[]>;
    console.error(`cache: ${Object.keys(cache).length} embedding bulundu`);
  } catch {
    console.error('embedding cache yok — hesaplanacak');
  }

  const missing = chunks.filter((c) => !cache[c.id]);
  console.error(`${missing.length} parça embed ediliyor (lokal, ~1 dk)…`);
  for (const [i, chunk] of missing.entries()) {
    cache[chunk.id] = await embed(`${chunk.file} > ${chunk.heading} ${chunk.text}`);
    if (i % 200 === 0) {
      await writeFile(CACHE, JSON.stringify(cache));
      console.error(`  ${i}/${missing.length}`);
    }
  }
  await writeFile(CACHE, JSON.stringify(cache));

  const vectors = chunks.map((c: Chunk) => cache[c.id]!);
  const questionsEmbed: Record<string, number[]> = {};
  for (const q of questions) questionsEmbed[q.q] = await embed(q.q);

  // recall@5: BM25 ile aynı etiketler üzerinden
  let recallSum = 0;
  let hits = 0;
  const misses: string[] = [];
  for (const label of LABELS) {
    const q = questions[label.index - 1];
    const qv = questionsEmbed[q.q];
    const top = chunks
      .map((c, i) => ({ c, score: cosine(qv, vectors[i]) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, TOP_K)
      .map((s) => s.c.file);
    const found = label.relevantFiles.filter((file) => top.includes(file));
    recallSum += found.length / label.relevantFiles.length;
    if (found.length > 0) hits += 1;
    else misses.push(`S${label.index}: ${q.q}`);
  }

  console.log(`\n--- embedding deneyi (${EMBED_MODEL}, top-${TOP_K}) vs BM25 ---`);
  console.log(`recall@5: ${(recallSum / LABELS.length * 100).toFixed(0)}%  (BM25: %52)`);
  console.log(`hit-rate@5: ${(hits / LABELS.length * 100).toFixed(0)}%  (BM25: %70)`);
  misses.forEach((m) => console.log(`  kaçtı: ${m}`));
}

main().catch((error: unknown) => {
  console.error(`hata: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
