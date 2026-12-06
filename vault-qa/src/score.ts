/**
 * score.ts — görev 4: retrieval skoru (glue; ground truth etiketleri bu dosyada sabit).
 *
 * Üç metrik:
 *  1. recall@5 — etiketlenmiş alakalı dosyaların kaçına top-5'te değdi (parça bazında)
 *  2. citation doğruluğu — answer.jsonl'daki etiketler retrieval parçalarında gerçekten var mı
 *  3. cevapsız soru oranı — modelin "yetersiz bağlam" dediği soruların oranı
 *
 * Ground truth, notlar okunarak elle etiketlendi (ajan; kullanıcı finalde denetler).
 * Kullanım: npm run score
 */

import { readFile } from 'node:fs/promises';
import { buildIndex, search } from './retrieval.ts';
import { validateCitations } from './answer.ts';

const VAULT_DIR = '/Users/sam/AI-Workspace/from anthropic';

type Label = { index: number; relevantFiles: string[] };

/** questions.json sırasıyla: her soru için cevabın yaşadığı dosyalar (dosya adı, .md'siz). */
export const LABELS: Label[] = [
  { index: 1, relevantFiles: ['01 - What are Skills', '04 - Skills vs Other Claude Code Features'] },
  { index: 2, relevantFiles: ['04 - Defining Tools with MCP', '07 - Defining Resources', '09 - Defining Prompts'] },
  { index: 3, relevantFiles: ['01 - What are Subagents', '04 - Using Subagents Effectively'] },
  { index: 4, relevantFiles: ['05 - Explore Plan Code Commit'] },
  { index: 5, relevantFiles: ['08 - Kod öncesi planlama'] },
  { index: 6, relevantFiles: ['13 - Claude için geri bildirim döngüsü', '15 - Claude ile kod incelemesi'] },
  { index: 7, relevantFiles: ['04 - Next Token Prediction', '07 - Steerability'] },
  { index: 8, relevantFiles: ['02 - Pilot Design', '07 - 30-Day Claude Code Activation'] },
  { index: 9, relevantFiles: ['03 - Choosing the Right Model'] },
  { index: 10, relevantFiles: ['01 - Steering Long Sessions', '04 - Permission Modes', '08 - Trust It Verifying Unsupervised Runs'] },
  { index: 11, relevantFiles: ['12 - Hooks'] },
  { index: 12, relevantFiles: ['06 - Working Memory'] },
  { index: 13, relevantFiles: ['02 - Pilot Design'] },
  { index: 14, relevantFiles: ['04 - Permission Modes'] },
  { index: 15, relevantFiles: ['05 - Sharing Skills'] },
  { index: 16, relevantFiles: ['07 - Defining Resources'] },
  { index: 17, relevantFiles: ['13 - Claude için geri bildirim döngüsü', '15 - Claude ile kod incelemesi'] },
  { index: 18, relevantFiles: ['08 - The CLAUDE.md File'] },
  { index: 19, relevantFiles: ['04 - Next Token Prediction'] },
  { index: 20, relevantFiles: ['01 - Steering Long Sessions'] },
];

type AnswerRecord = {
  index: number;
  question: string;
  course: string;
  chunks: string[];
  citations: string[];
  noCitation: boolean;
  saysInsufficient: boolean;
  unresolvable: boolean;
};

async function main(): Promise<void> {
  const chunks = await buildIndex(VAULT_DIR);
  const questions = JSON.parse(await readFile(new URL('../questions.json', import.meta.url), 'utf8')) as { q: string }[];
  const answers = (await readFile(new URL('../logs/answer.jsonl', import.meta.url), 'utf8'))
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as AnswerRecord);

  // ---- 1. recall@5
  const byIndex = new Map(LABELS.map((l) => [l.index, l]));
  let recallSum = 0;
  let hits = 0;
  const misses: string[] = [];

  for (const question of questions.entries()) {
    const [index, q] = question;
    const label = byIndex.get(index + 1)!;
    const top = search(chunks, q.q, 5);
    const retrievedFiles = new Set(top.map((c) => c.file));
    const found = label.relevantFiles.filter((file) => retrievedFiles.has(file));
    recallSum += found.length / label.relevantFiles.length;
    if (found.length > 0) hits += 1;
    else misses.push(`S${index + 1} (${q.q})`);
  }
  const recallAt5 = recallSum / questions.length;
  const hitRate5 = hits / questions.length;

  // ---- 2. citation doğruluğu — etiketin dayandığı parçalar answer'ın bağlamındaydı
  let citationTotal = 0;
  let citationValid = 0;
  for (const record of answers) {
    // kaydın kendi top-5 parçalarını yeniden kur
    const allowed = record.chunks.map((id) => {
      const [course, file, heading] = id.split(' > ');
      return chunks.find((c) => c.course === course && c.file === file && c.heading === heading)!;
    });
    const check = validateCitations(record.citations.join(' '), allowed);
    citationTotal += check.citations.length;
    citationValid += check.citations.length - check.invalid.length;
  }
  const citationAccuracy = citationTotal === 0 ? 0 : citationValid / citationTotal;

  // ---- 3. cevapsız soru oranı
  const unanswered = answers.filter((a) => a.saysInsufficient).length;
  const unresolvable = answers.filter((a) => a.unresolvable).length;
  const noCitation = answers.filter((a) => a.citations.length === 0 && !a.saysInsufficient).length;

  console.log('--- görev 4: skorlama ---');
  console.log(`recall@5 (parça dosyası bazında, ortalama): ${(recallAt5 * 100).toFixed(0)}%`);
  console.log(`hit-rate@5 (≥1 alakalı parça): ${(hitRate5 * 100).toFixed(0)}% (${hits}/10)`);
  if (misses.length > 0) console.log(`  tam ıskalayan: ${misses.join(', ')}`);
  console.log(`citation doğruluğu: ${(citationAccuracy * 100).toFixed(0)}% (${citationValid}/${citationTotal} etiket)`);
  console.log(`cevapsız ("yetersiz bağlam"): ${unanswered}/10 · çözülemeyen (uydurma etiket kaldı): ${unresolvable}/10 · etiketsiz cevap: ${noCitation}/10`);
}

main().catch((error: unknown) => {
  console.error(`hata: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
