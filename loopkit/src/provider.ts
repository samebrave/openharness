/**
 * provider.ts — model çağrısı. Tek giriş noktası: chat().
 *
 * Kararlar:
 *  - OpenAI uyumlu /chat/completions konuşur; OpenRouter, Ollama, Mistral aynı şemayı kabul eder.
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
      if (message.toolCalls.length > 0) {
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

export async function chat(request: ChatRequest, config: Config): Promise<ChatResponse> {
  const url = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const body: Record<string, unknown> = {
    model: config.model,
    messages: request.messages.map(toWireMessage),
    max_tokens: config.maxOutputTokens,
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

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`[${config.provider}] HTTP ${response.status}: ${text.slice(0, 400)}`);
  }

  let parsed: WireResponse;
  try {
    parsed = JSON.parse(text) as WireResponse;
  } catch {
    throw new Error(`[${config.provider}] yanıt JSON değil: ${text.slice(0, 200)}`);
  }

  if (parsed.error) {
    const message = typeof parsed.error === 'string' ? parsed.error : (parsed.error.message ?? 'bilinmeyen hata');
    throw new Error(`[${config.provider}] provider hatası: ${message}`);
  }

  const choice = parsed.choices?.[0];
  if (!choice) {
    throw new Error(`[${config.provider}] yanıtta choices yok: ${text.slice(0, 200)}`);
  }

  const toolCalls: ToolCall[] = (choice.message?.tool_calls ?? []).map((call, index) => ({
    id: call.id ?? `call_${index}`,
    name: call.function?.name ?? '',
    argumentsJson: call.function?.arguments ?? '{}',
  }));

  return {
    text: choice.message?.content ?? '',
    toolCalls,
    usage: {
      inputTokens: parsed.usage?.prompt_tokens ?? 0,
      outputTokens: parsed.usage?.completion_tokens ?? 0,
    },
    stopReason: toStopReason(choice.finish_reason, toolCalls.length > 0),
  };
}
