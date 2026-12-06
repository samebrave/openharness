/**
 * loop.ts — ajan döngüsü.
 *
 * Kararlar:
 *  - Tur ve bütçe kontrolü **çağrıdan önce** (Q3): limit, sonraki çağrıyı engeller.
 *  - Maliyet burada toplanır (Q4): TaskResult.usd tek doğruluk kaynağı.
 *  - Araç hatası döngüyü çökertmez; modele `hata: ...` metni olarak döner (Q2).
 *  - Her tur log.ts'e JSONL olarak yazılır.
 */

import type { Config } from './env.ts';
import { appendTurn, estimateUsd, type TurnRecord } from './log.ts';
import { chat } from './provider.ts';
import { dispatch, toolDefinitions } from './tools.ts';
import type { ChatResponse, Message, TaskResult } from './types.ts';

const SYSTEM_PROMPT = `Sen bir terminal ajanısın. Verilen görevi, sana açık olan araçlarla tamamla.

Kurallar:
- Önce durumu gör: gerekli dosyaları oku, klasörü listele.
- Araç hataları bir bilgidir; tekrar denemeden önce hatayı oku ve yaklaşımını değiştir.
- Geri dönülemez işlem yapma; yazma yalnız çalışma dizini içinde.
- Dosyaya yazman gereken görevlerde write_file aracını adıyla kullan; izin sorma, doğrudan yap.
- Komut çalıştıracaksan yalnız izinli olanları dene: git status, git diff, git log, ls, rg, grep, npm test, npx tsc.
- Aradığına dair eşleşme bulduğun an raporu yaz; aynı sonucu tekrar tekrar doğrulama.
- Görev bittiğinde araç çağırmayı bırak ve sonucu kısa, somut biçimde yaz.
- Türkçe ve madde madde yaz; yaptığın işi abartma.`;

/**
 * Döngünün dış dünyaya bağlandığı tek yer. Testte sahte, çalışırken gerçek gelir:
 * döngü mantığını ağ olmadan sınamanın yolu budur (bağımlılık enjeksiyonu).
 */
export type LoopDeps = {
  chat: (
    request: { messages: Message[]; tools: ReturnType<typeof toolDefinitions> },
    config: Config,
    onDelta?: (delta: string) => void,
  ) => Promise<ChatResponse>;
  dispatch: (call: { id: string; name: string; argumentsJson: string }) => Promise<{ ok: true; content: string } | { ok: false; error: string }>;
  appendTurn: (runId: string, record: TurnRecord) => Promise<void>;
};

const realDeps: LoopDeps = { chat, dispatch, appendTurn };

export async function runTask(
  task: string,
  config: Config,
  runId: string,
  deps: LoopDeps = realDeps,
  onDelta?: (delta: string) => void,
): Promise<TaskResult> {
  const messages: Message[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: task },
  ];
  const tools = toolDefinitions();

  let turns = 0;
  let usd = 0;
  let lastText = '';

  while (true) {
    if (turns >= config.maxTurns) {
      return { text: lastText || '(tur limiti doldu, cevap yok)', turns, usd, stoppedBecause: 'max_turns' };
    }
    if (usd >= config.maxUsdPerRun) {
      return { text: lastText || '(bütçe doldu, cevap yok)', turns, usd, stoppedBecause: 'budget' };
    }

    turns += 1;
    const startedAt = Date.now();

    let response: ChatResponse;
    try {
      response = await deps.chat({ messages, tools }, config, onDelta);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await deps.appendTurn(runId, {
        turn: turns,
        model: config.model,
        inputTokens: 0,
        outputTokens: 0,
        usd,
        ms: Date.now() - startedAt,
        stopReason: 'error',
        toolArgsPreview: message.slice(0, 200),
      });
      return { text: lastText || `(model çağrısı başarısız: ${message})`, turns, usd, stoppedBecause: 'error' };
    }

    // Provider usage raporlamıyorsa bütçe freni süs olmasın: tur başına sabit maliyet say.
    const usageMissing = response.usage.inputTokens === 0 && response.usage.outputTokens === 0;
    const turnUsd = usageMissing ? config.fallbackUsdPerTurn : estimateUsd(response.usage.inputTokens, response.usage.outputTokens);
    usd += turnUsd;
    if (response.text.trim() !== '') {
      lastText = response.text;
    }

    messages.push({ role: 'assistant', content: response.text, toolCalls: response.toolCalls });

    for (const call of response.toolCalls) {
      const result = await deps.dispatch(call);
      messages.push({
        role: 'tool',
        toolCallId: call.id,
        content: result.ok ? result.content : `hata: ${result.error}`,
      });
    }

    await deps.appendTurn(runId, {
      turn: turns,
      model: config.model,
      ...(response.toolCalls[0]?.name ? { toolName: response.toolCalls[0].name } : {}),
      ...(response.toolCalls[0]?.argumentsJson
        ? { toolArgsPreview: response.toolCalls[0].argumentsJson.slice(0, 120) }
        : {}),
      inputTokens: response.usage.inputTokens,
      outputTokens: response.usage.outputTokens,
      usd: turnUsd,
      ms: Date.now() - startedAt,
      stopReason: response.stopReason,
      ...(usageMissing ? { usageMissing: true } : {}),
    });

    if (response.stopReason !== 'tool_calls' || response.toolCalls.length === 0) {
      return { text: response.text, turns, usd, stoppedBecause: 'done' };
    }
  }
}
