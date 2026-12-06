/**
 * retrieval.ts — SPINE (ajan yazdı, kullanıcı finalde inceleyecek; WORKFLOW 5. adım uygulanacak).
 *
 * Görev 2: sorgu → en iyi 5 parça.
 *
 * Kararlar:
 *  - Chunking: başlık bazlı. Notlar zaten ders ders ayrıldığı için markdown başlığı (#/##/###)
 *    doğal parça sınırı. Bir başlığın gövdesi bir parça; başlıksız dosya başı da bir parça.
 *    Parça kimliği: `klasör > dosya > başlık` — citation etiketi bu kimlikten üretilir (görev 3'te kodla bağlanacak).
 *  - Skorlama: BM25 (k1=1.5, b=0.75). Embedding'e erken geçmek brief'in tuzak listesinde;
 *    bu ölçekte kelime-istatistiği yeterli, önce ölç.
 *  - Tokenleştirme: küçük harf + harf/rakam dışını böl. Türkçe ek sarfı bilerek yapılmıyor:
 *    BM25 kısmi eşleşmeyi sorgu-kelime kesişimiyle zaten yakalar; stemmer bağımlılığı istemiyoruz.
 *  - retrieve() sıralı döner; çağıran bağlamı kendi toplar.
 */

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

export type Chunk = {
  id: string;          // "klasör > dosya > başlık"
  course: string;
  file: string;
  heading: string;
  text: string;
  tokens: string[];
};

const K1 = 1.5;
const B = 0.75;

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-zçğıöşü0-9]+/)
    .filter((token) => token.length > 1);
}

/** Bir md dosyasını başlık sınırlarına göre parçalara böler. */
function chunkFile(course: string, file: string, content: string): Chunk[] {
  const chunks: Chunk[] = [];
  const lines = content.split('\n');
  let heading = '(dosya başı)';
  let body: string[] = [];

  const flush = () => {
    const text = body.join('\n').trim();
    if (text.length < 40) return; // neredeyse boş parçaları endekse alma
    chunks.push({
      id: `${course} > ${file} > ${heading}`,
      course,
      file,
      heading,
      text,
      // dosya adı da endekste: sorgu kelimesi çoğu zaman dosya başlığında yaşar (ör. "plan" ↔ "Explore Plan Code Commit")
      tokens: tokenize(`${file} ${heading} ${text}`),
    });
  };

  for (const line of lines) {
    if (/^#{1,3}\s/.test(line)) {
      flush();
      heading = line.replace(/^#+\s*/, '').trim();
      body = [];
    } else {
      body.push(line);
    }
  }
  flush();
  return chunks;
}

export async function buildIndex(vaultDir: string): Promise<Chunk[]> {
  const chunks: Chunk[] = [];
  const courses = (await readdir(vaultDir, { withFileTypes: true })).filter((e) => e.isDirectory());
  for (const course of courses) {
    const courseDir = path.join(vaultDir, course.name);
    const files = (await readdir(courseDir, { withFileTypes: true })).filter((e) => e.isFile() && e.name.endsWith('.md'));
    for (const file of files) {
      const content = await readFile(path.join(courseDir, file.name), 'utf8');
      chunks.push(...chunkFile(course.name, file.name.replace(/\.md$/, ''), content));
    }
  }
  return chunks;
}

/**
 * BM25: her sorgu terimi için ters belge frekansı × terim frekansı doygunluğu.
 * Parça uzunluğu ceza katsayısı b ile normlanır; skor = terim skorlarının toplamı.
 *
 * Türkçe ek toleransı: "plan modunu" sorgusu notlardaki "plan modu"nu kaçırmamak için
 * terim eşleşmesi önek bazlı — ortak önek ≥4 harf ise aynı terim sayılır (mini stem, stemmer yok).
 */
function matchesTerm(chunkToken: string, term: string): boolean {
  if (chunkToken === term) return true;
  const shorter = chunkToken.length <= term.length ? chunkToken : term;
  const longer = shorter === chunkToken ? term : chunkToken;
  return shorter.length >= 4 && longer.startsWith(shorter);
}

export function search(chunks: Chunk[], query: string, k: number): Chunk[] {
  const queryTokens = [...new Set(tokenize(query))];
  if (queryTokens.length === 0) return [];

  const N = chunks.length;
  const avgLen = chunks.reduce((sum, c) => sum + c.tokens.length, 0) / N;

  const df = new Map<string, number>();
  for (const term of queryTokens) {
    let count = 0;
    for (const chunk of chunks) {
      if (chunk.tokens.some((token) => matchesTerm(token, term))) count += 1;
    }
    df.set(term, count);
  }

  const scored = chunks.map((chunk) => {
    const len = chunk.tokens.length;
    let score = 0;
    for (const term of queryTokens) {
      const n = df.get(term) ?? 0;
      if (n === 0) continue;
      const idf = Math.log((N - n + 0.5) / (n + 0.5) + 1);
      const tf = chunk.tokens.filter((token) => matchesTerm(token, term)).length;
      score += idf * ((tf * (K1 + 1)) / (tf + K1 * (1 - B + B * (len / avgLen))));
    }
    return { chunk, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((s) => s.chunk);
}
