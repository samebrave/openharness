/**
 * env.ts — BENİM (iskelet). Provider seçimi ve sınırlar burada okunur.
 * Senin dosyaların: types.ts, provider.ts, tools.ts, loop.ts (bkz. stages/01-raw-loop.md)
 */

export type ProviderName = 'openrouter' | 'ollama' | 'mistral';

export interface Config {
  provider: ProviderName;
  baseUrl: string;
  model: string;
  apiKey: string;
  maxTurns: number;
  maxUsdPerRun: number;
  /** Her istekte gönderilen çıktı tavanı: tek turun bütçeyi aşma ihtimalini daraltır. */
  maxOutputTokens: number;
  /** Provider usage raporlamazsa tur başına sayılan muhafazakâr maliyet. */
  fallbackUsdPerTurn: number;
}

function need(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Eksik env: ${name}. .env.example'ı .env olarak kopyala ve doldur: cp .env.example .env`,
    );
  }
  return value;
}

function providerEnv(provider: ProviderName) {
  switch (provider) {
    case 'openrouter':
      return {
        baseUrl: process.env.OPENROUTER_BASE_URL ?? 'https://openrouter.ai/api/v1',
        model: need('OPENROUTER_MODEL'),
        apiKey: need('OPENROUTER_API_KEY'),
      };
    case 'ollama':
      return {
        baseUrl: process.env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434/v1',
        model: need('OLLAMA_MODEL'),
        apiKey: process.env.OLLAMA_API_KEY ?? 'ollama',
      };
    case 'mistral':
      return {
        baseUrl: process.env.MISTRAL_BASE_URL ?? 'https://api.mistral.ai/v1',
        model: need('MISTRAL_MODEL'),
        apiKey: need('MISTRAL_API_KEY'),
      };
  }
}

export function loadConfig(): Config {
  const raw = (process.env.PROVIDER ?? 'openrouter').trim().toLowerCase();
  if (raw !== 'openrouter' && raw !== 'ollama' && raw !== 'mistral') {
    throw new Error(`PROVIDER geçersiz: ${raw}. openrouter | ollama | mistral olmalı.`);
  }
  return {
    provider: raw,
    ...providerEnv(raw),
    maxTurns: Number(process.env.MAX_TURNS ?? 12),
    maxUsdPerRun: Number(process.env.MAX_USD_PER_RUN ?? 0.25),
    maxOutputTokens: Number(process.env.MAX_OUTPUT_TOKENS ?? 1024),
    fallbackUsdPerTurn: Number(process.env.FALLBACK_USD_PER_TURN ?? 0.01),
  };
}
