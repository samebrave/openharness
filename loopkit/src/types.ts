/**
 * types.ts — ajan döngüsünün veri sözleşmesi.
 *
 * Tasarım kararı: **mesaj merkezli durum** (B şekli değil A şekli).
 * Sebep: provider'a giden şey zaten mesaj listesi; olay listesi tutup ondan mesaj
 * türetmek, ilk sürümde iki temsili senkron tutma borcu getirir. Gözlemlenebilirlik
 * ihtiyacını `log.ts` ayrı satırlar yazarak karşılıyor (tur, araç, token).
 *
 * Wire (OpenAI uyumlu) → bizim tip eşlemesi:
 *   choices[0].message.content      → text
 *   choices[0].message.tool_calls[] → toolCalls[] ({ id, function: { name, arguments } })
 *   choices[0].finish_reason        → stopReason
 *   usage.prompt_tokens             → usage.inputTokens
 *   usage.completion_tokens         → usage.outputTokens
 *
 * Wire'da araç argümanı **JSON string**'dir, nesne değil. Bu yüzden burada string
 * tutuyoruz; parse + doğrulama `tools.ts`'in işi (tek doğruluk kaynağı: zod şeması).
 */

// ---------------------------------------------------------------- JSON

/** Modele giden araç şeması için yeterli JSON tip ailesi. */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export type JsonSchema = {
  type: 'object';
  properties: Record<string, JsonValue>;
  required?: string[];
  additionalProperties?: boolean;
};

// ---------------------------------------------------------------- Mesajlar

export type Role = 'system' | 'user' | 'assistant' | 'tool';

export type SystemMessage = {
  role: 'system';
  content: string;
};

export type UserMessage = {
  role: 'user';
  content: string;
};

export type AssistantMessage = {
  role: 'assistant';
  /** Araç çağrısı yoksa boş dize olabilir; wire'da content null dönebilir. */
  content: string;
  /** Metin cevabında boş dizi. */
  toolCalls: ToolCall[];
};

/** Modelin istediği tek bir araç çağrısı. `argumentsJson` henüz doğrulanmadı. */
export type ToolCall = {
  /** Wire: tool_calls[].id — araç sonucu bu id ile eşleşir. */
  id: string;
  /** Wire: tool_calls[].function.name */
  name: string;
  /** Wire: tool_calls[].function.arguments — JSON string, nesne değil. */
  argumentsJson: string;
};

/**
 * Araç sonucu mesajı. Wire'da `role: "tool"` ve eşleşme alanı `tool_call_id`.
 * `ok: false` durumunda da bu mesaj gönderilir: hata, modelin görebildiği bir veridir.
 */
export type ToolMessage = {
  role: 'tool';
  toolCallId: string;
  content: string;
};

export type Message = SystemMessage | UserMessage | AssistantMessage | ToolMessage;

// ---------------------------------------------------------------- Araç tanımı

export type ToolDefinition = {
  name: string;
  description: string;
  /** Wire: tools[].function.parameters */
  parameters: JsonSchema;
};

// ---------------------------------------------------------------- Model cevabı

export type StopReason =
  | 'stop' // model işini bitirdi
  | 'tool_calls' // araç çağrısı istiyor (wire adı; biz 'tool_use' demiyoruz ki eşleme tek yer olsun)
  | 'length' // çıktı sınırına çarptı: cevap yarım
  | 'content_filter' // içerik filtresi
  | 'error'; // bizim eklediğimiz: istek başarısız, döngü karar verir

export type Usage = {
  inputTokens: number;
  outputTokens: number;
};

export type ChatResponse = {
  text: string;
  /** Her zaman dizi; çağrı yoksa boş. */
  toolCalls: ToolCall[];
  /** Provider raporlamıyorsa 0 yaz ve logda işaretle — tahmin etme. */
  usage: Usage;
  stopReason: StopReason;
};

// ---------------------------------------------------------------- Provider sözleşmesi

export type ChatRequest = {
  messages: Message[];
  tools: ToolDefinition[];
};

// ---------------------------------------------------------------- Görev sonucu (cli.ts bunu bekliyor)

export type StoppedBecause = 'done' | 'max_turns' | 'budget' | 'error';

export type TaskResult = {
  text: string;
  turns: number;
  usd: number;
  stoppedBecause: StoppedBecause;
};

/** Araç çalıştırma sonucu: exception değil, veri. */
export type ToolResult =
  | { ok: true; content: string }
  | { ok: false; error: string };
