/**
 * graders.ts — SPINE (ajan yazdı, kullanıcı finalde inceleyecek; WORKFLOW 5. adım).
 *
 * Görev 2: deterministik kontroller. Judge çağrılmadan önce hepsi koşar; geçen görev
 * judge'a gitmez (maliyet). Kontrol tipleri:
 *   containsAll  — cevap metninde listedeki HER kelime geçmeli
 *   fileExists   — belirtilen dosya oluşmuş olmalı
 *   fileContains — dosya oluşmuş + listeden en az biri içeriğinde geçmeli
 *   jsonValid    — dosya geçerli JSON olmalı
 *   citationsMin — cevapta ≥ min geçerli citation etiketi olmalı
 *   judge        — deterministik kontrol yok; LLM judge'a gider
 *
 * Grader'lar saf tutuldu: ortam çalıştırmaz, sadece cevap/dosya üzerinde karar verir.
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';

export type Control =
  | { type: 'containsAll'; any: string[] }
  | { type: 'fileExists'; path: string }
  | { type: 'fileContains'; path: string; any: string[] }
  | { type: 'jsonValid'; path: string }
  | { type: 'citationsMin'; min: number }
  | { type: 'judge' };

export type GraderInput = {
  answer: string;
  citations: string[];
  /** loopkit görevleri için çalışma dizini (loopkit kökü); vault-qa için gerekmez. */
  cwd: string;
};

export type GraderResult = { pass: boolean; detail: string; needsJudge: boolean };

export async function runGrader(control: Control, input: GraderInput): Promise<GraderResult> {
  switch (control.type) {
    case 'judge':
      return { pass: false, detail: 'judge gerekiyor', needsJudge: true };

    case 'containsAll': {
      const missing = control.any.filter((word) => !input.answer.toLowerCase().includes(word.toLowerCase()));
      return missing.length === 0
        ? { pass: true, detail: `tüm beklenen kelimeler var (${control.any.length})`, needsJudge: false }
        : { pass: false, detail: `eksik kelimeler: ${missing.join(', ')}`, needsJudge: false };
    }

    case 'fileExists': {
      try {
        require_fileExists(control.path, input.cwd);
        return { pass: true, detail: 'dosya var', needsJudge: false };
      } catch {
        return { pass: false, detail: `dosya yok: ${control.path}`, needsJudge: false };
      }
    }

    case 'fileContains': {
      let content: string;
      try {
content = await require_fileExists(control.path, input.cwd);
      } catch {
        return { pass: false, detail: `dosya yok: ${control.path}`, needsJudge: false };
      }
      const hit = control.any.find((word) => content.toLowerCase().includes(word.toLowerCase()));
      return hit !== undefined
        ? { pass: true, detail: `dosya var ve '${hit}' içeriyor`, needsJudge: false }
        : { pass: false, detail: `dosya var ama beklenen içerik yok: ${control.any.join(', ')}`, needsJudge: false };
    }

    case 'jsonValid': {
      let content: string;
      try {
content = await require_fileExists(control.path, input.cwd);
      } catch {
        return { pass: false, detail: `dosya yok: ${control.path}`, needsJudge: false };
      }
      try {
        JSON.parse(content);
        return { pass: true, detail: 'geçerli JSON', needsJudge: false };
      } catch {
        return { pass: false, detail: 'JSON geçersiz', needsJudge: false };
      }
    }

    case 'citationsMin':
      return input.citations.length >= control.min
        ? { pass: true, detail: `${input.citations.length} etiket ≥ ${control.min}`, needsJudge: false }
        : { pass: false, detail: `etiket yetersiz: ${input.citations.length}/${control.min}`, needsJudge: false };
  }
}

function require_fileExists(file: string, cwd: string): string {
  return readFile(path.resolve(cwd, file), 'utf8');
}
