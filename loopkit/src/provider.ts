/**
 * provider.ts — model çağrısı. Tek giriş noktası: chat().
 *
 * Kararlar:
 *  - OpenAI uyumlu /chat/completions konuşur; OpenRouter, Ollama, Mistral aynı şemayı kabul eder.
 *  - Akış (stream: true) SSE ile okunur: metin parça parça gelir, araç argümanları
 *    `index` bazında birikimli toplanır. `onDelta` verilirse her metin parçası buraya düşer (görev 5).
 *  - Akış `[DONE]`'e ulaşmadan koparsa birikmiş veri PARSE EDİLMEZ: yarım JSON'un
 *    geçerli sanılması riski yerine açık hata fırlatılır (görev 5 kabul kriteri).
 *  - Araç argümanı wire'da JSON string'dir: olduğu gibi `argumentsJson` içine konur, parse edilmez (Q1).
 *  - finish_reason wire adıyla taşınır (Q3): eşleme sadece burada, tek yerde.
 *  - usage raporlanmıyorsa 0 yazılır; tahmin edilmez.
 */

import type { Config } from './env.ts';
import type { ChatRequest, ChatResponse, Message, StopReason, ToolCall, ToolDefinition } from './types.ts';

const TIMEOUT_MS = 120_000;

type WireToolCall = {
  id?: string;
  type?: string;
  function?: { name?: string; arguments?: string };
};

type WireChoice = {
  message?: { content?: string | null; tool_calls?: WireToolCall[] | null };
  finish_reason?: string;
};

type WireResponse = {
  choices?: WireChoice[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  error?: { message?: string } | string;
};

type WireDelta = {
  content?: string | null;
  tool_calls?: { index?: number; id?: string; function?: { name?: string; arguments?: string } }[];
  finish_reason?: string | null;
};

type WireChunk = {
  choices?: { delta?: WireDelta; finish_reason?: string | null }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number } | null;
  error?: { message?: string } | string;
};

function toWireMessage(message: Message): Record<string, unknown> {
  switch (message.role) {
    case 'system':
      return { role: 'system', content: message.content };
    case 'user':
      return { role: 'user', content: message.content };
    case 'assistant': {
      const wire: Record<string, unknown> = {
        role: 'assistant',
        content: message.content === '' ? null : message.content,
      };
      // toolCalls alanı olmayan düz metin assistant mesajı meşrudur; yoksa boş kabul edilir.
      if ((message.toolCalls ?? []).length > 0) {
        wire.tool_calls = message.toolCalls.map((call) => ({
          id: call.id,
          type: 'function',
          function: { name: call.name, arguments: call.argumentsJson },
        }));
      }
      return wire;
    }
    case 'tool':
      return { role: 'tool', tool_call_id: message.toolCallId, content: message.content };
  }
}

function toWireTools(tools: ToolDefinition[]): Record<string, unknown>[] {
  return tools.map((tool) => ({
    type: 'function',
    function: { name: tool.name, description: tool.description, parameters: tool.parameters },
  }));
}

function toStopReason(raw: string | undefined, hasToolCalls: boolean): StopReason {
  switch (raw) {
    case 'stop':
      return 'stop';
    case 'tool_calls':
    case 'function_call':
      return 'tool_calls';
    case 'length':
      return 'length';
    case 'content_filter':
      return 'content_filter';
    default:
      // Bazı provider'lar finish_reason'ı boş bırakır; araç çağrısı varsa niyeti bellidir.
      return hasToolCalls ? 'tool_calls' : 'stop';
  }
}

export async function chat(
  request: ChatRequest,
  config: Config,
  onDelta?: (delta: string) => void,
): Promise<ChatResponse> {
  const url = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const body: Record<string, unknown> = {
    model: config.model,
    messages: request.messages.map(toWireMessage),
    max_tokens: config.maxOutputTokens,
    stream: true,
    // Akışta usage normalde gelmez; isteyelim. Desteklemeyen provider sessizce yok sayar.
    stream_options: { include_usage: true },
  };
  if (request.tools.length > 0) {
    body.tools = toWireTools(request.tools);
    body.tool_choice = 'auto';
  }

  const started = Date.now();
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch((error: unknown) => {
    throw new Error(`[${config.provider}] istek atılamadı (${Date.now() - started}ms): ${String(error)}`);
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`[${config.provider}] HTTP ${response.status}: ${text.slice(0, 400)}`);
  }
  if (!response.body) {
    throw new Error(`[${config.provider}] yanıt gövdesi yok`);
  }

  // ---- SSE okuma: satır satır `data:` olayları; metin ve araç argümanları birikir.
  let text = '';
  let sawDone = false;
  let finishReason: string | undefined;
  let usage: WireResponse['usage'] | undefined;
  // Araç çağrıları index bazında birikir: id/name ilk parçada, arguments parça parça uzar.
  const toolAcc = new Map<number, { id: string; name: string; arguments: string }>();

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let lineBuf = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      lineBuf += decoder.decode(value, { stream: true });
      const lines = lineBuf.split('\n');
      lineBuf = lines.pop() ?? ''; // son satır muhtemelen yarım; sonraki chunk'a taşınır
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed === '' || trimmed.startsWith(':')) continue;
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === '[DONE]') {
          sawDone = true;
          continue;
        }
        let chunk: WireChunk;
        try {
          chunk = JSON.parse(payload) as WireChunk;
        } catch {
          // Tek olay bozuksa da akış güvenli sayılmaz: kesinti kabulüne düşer (aşağıdaki catch).
          throw new Error(`akış olayı JSON değil: ${payload.slice(0, 200)}`);
        }
        if (chunk.error) {
          const message = typeof chunk.error === 'string' ? chunk.error : (chunk.error.message ?? 'bilinmeyen hata');
          throw new Error(`[${config.provider}] provider hatası: ${message}`);
        }
        if (chunk.usage) usage = chunk.usage;
        const choice = chunk.choices?.[0];
        if (!choice) continue;
        if (choice.delta?.content) {
          text += choice.delta.content;
          onDelta?.(choice.delta.content);
        }
        for (const call of choice.delta?.tool_calls ?? []) {
          const index = call.index ?? 0;
          const acc = toolAcc.get(index) ?? { id: '', name: '', arguments: '' };
          if (call.id) acc.id = call.id;
          // gpt-oss akışta muhakeme kanal işaretlerini (<|channel|>) araç adına sızdırabiliyor;
          // işaret parçalara bölünerek gelebildiği için ham adı biriktirip sonda temizleriz.
          if (call.function?.name) acc.name += call.function.name;
          if (call.function?.arguments) acc.arguments += call.function.arguments;
          toolAcc.set(index, acc);
        }
        if (choice.finish_reason) finishReason = choice.finish_reason;
      }
    }
  } catch (error) {
    // Kesinti: birikmiş veriyi parse etmeden açık hata ver.
    throw new Error(`[${config.provider}] akış yarıda kesildi (${Date.now() - started}ms): ${String(error)}`);
  }

  if (!sawDone) {
    // Akış gövdesi [DONE] olmadan kapandı: veri yarım olabilir; yarım JSON'u asla parse etme.
    throw new Error(`[${config.provider}] akış [DONE] olmadan kapandı (${Date.now() - started}ms) — yanıt yarım sayılır`);
  }

  const toolCalls: ToolCall[] = [...toolAcc.entries()]
    .sort(([a], [b]) => a - b)
    .map(([index, acc]) => ({
      id: acc.id || `call_${index}`,
      name: acc.name.split('<|')[0] || `tool_${index}`,
      argumentsJson: acc.arguments || '{}',
    }));

  return {
    text,
    toolCalls,
    usage: {
      inputTokens: usage?.prompt_tokens ?? 0,
      outputTokens: usage?.completion_tokens ?? 0,
    },
    stopReason: toStopReason(finishReason, toolCalls.length > 0),
  };
}
