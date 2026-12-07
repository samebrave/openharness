/**
 * tools.ts — araç tanımları, doğrulama ve çalıştırma (dispatch).
 *
 * Kararlar:
 *  - Argüman parse + doğrulama burada (Q1). Tek doğruluk kaynağı zod şeması; modele giden
 *    JSON schema da aynı şemadan üretilir (zod-to-json-schema).
 *  - Hiçbir araç exception fırlatmaz: hata da bir sonuçtur → { ok: false, error } (Q2).
 *  - run_command kabuk kullanmaz: argv ile execFile (Q5). Allowlist bu dosyada sabit.
 *  - Yazma yalnız çalışma dizini ağacına; tehlikeli komutlar reddedilir (Q6).
 */

import { execFile } from 'node:child_process';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { z } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';
import type { JsonSchema, ToolCall, ToolDefinition, ToolResult } from './types.ts';

const run = promisify(execFile);

/** Çalışma dizini çağrı anında okunur: eval runner gibi farklı köklerden koşan
 *  konuklar (chdir) doğru dizinde çalışsın. Sabit CWD modül yükleme anına yapışırdı. */
const getCwd = () => process.cwd();
const READ_LIMIT_BYTES = 200_000;
const OUTPUT_LIMIT_CHARS = 8_000;
const COMMAND_TIMEOUT_MS = 30_000;

// ---------------------------------------------------------------- şemalar

const readFileArgs = z.object({
  path: z.string().min(1).describe('Okunacak dosyanın yolu (göreli veya mutlak)'),
});

const writeFileArgs = z.object({
  path: z.string().min(1).describe('Yazılacak dosyanın yolu; çalışma dizini içinde olmalı'),
  content: z.string().describe('Dosyanın tam yeni içeriği'),
});

const listDirArgs = z.object({
  path: z.string().min(1).describe('Listelenecek klasörün yolu'),
});

const runCommandArgs = z.object({
  command: z
    .union([z.array(z.string()).min(1), z.string().min(1)])
    .describe(
      'Argv dizisi tercih edilir: ["rg","iki kelime","src"]. Dize verilirse boşlukla bölünür ve tırnak desteklenmez.',
    ),
});

function schemaOf(schema: z.ZodTypeAny): JsonSchema {
  return zodToJsonSchema(schema, { target: 'openAi' }) as unknown as JsonSchema;
}

export function toolDefinitions(): ToolDefinition[] {
  return [
    {
      name: 'read_file',
      description: 'Bir metin dosyasını okur.',
      parameters: schemaOf(readFileArgs),
    },
    {
      name: 'write_file',
      description: 'Bir dosyayı tümüyle yazar; klasör yoksa oluşturur.',
      parameters: schemaOf(writeFileArgs),
    },
    {
      name: 'list_dir',
      description: 'Bir klasörün içeriğini listeler (alt klasörler "/" ile işaretli).',
      parameters: schemaOf(listDirArgs),
    },
    {
      name: 'run_command',
      description:
        'İzinli komutlardan birini çalıştırır ve çıktısını döner. Kabuk yoktur; tehlikeli komutlar reddedilir.',
      parameters: schemaOf(runCommandArgs),
    },
  ];
}

// ---------------------------------------------------------------- güvenlik

function insideCwd(target: string): boolean {
  const resolved = path.resolve(getCwd(), target);
  return resolved === getCwd() || resolved.startsWith(getCwd() + path.sep);
}

const ALLOWED_COMMANDS: string[][] = [
  ['git', 'status'],
  ['git', 'diff'],
  ['git', 'log'],
  ['ls'],
  ['rg'],
  ['grep'],
  ['npm', 'test'],
  ['npx', 'tsc'],
];

const FORBIDDEN = [
  /\brm\s+-[a-z]*[rf]/i,
  /\bgit\s+(push|reset|clean|checkout\s+--)/i,
  /\bsudo\b/i,
  /\b(mkfs|dd)\b/i,
  /\bchmod\s+777\b/i,
];

function toArgv(command: string[] | string): { argv: string[] } | { error: string } {
  if (Array.isArray(command)) {
    return { argv: command };
  }
  if (/["']/.test(command)) {
    return { error: 'tırnak kullanılamaz: komutu argv dizisi olarak ver — ör. ["rg","iki kelime","src"]' };
  }
  return { argv: command.trim().split(/\s+/) };
}

function checkArgv(argv: string[]): { argv: string[] } | { error: string } {
  const forbidden = FORBIDDEN.find((pattern) => pattern.test(argv.join(' ')));
  if (forbidden) {
    return { error: `reddedildi: yasaklı komut deseni (${String(forbidden)})` };
  }
  const allowed = ALLOWED_COMMANDS.some((prefix) => prefix.every((word, index) => argv[index] === word));
  if (!allowed) {
    return { error: `reddedildi: izin listesinde yok — izinliler: ${ALLOWED_COMMANDS.map((p) => p.join(' ')).join(', ')}` };
  }
  return { argv };
}

// ---------------------------------------------------------------- araç gövdeleri

const HASSAS_DOSYA = /(^|\/)\.env(\..*)?$/;

async function readFileTool(args: z.infer<typeof readFileArgs>): Promise<ToolResult> {
  if (!insideCwd(args.path)) {
    return { ok: false, error: `okuma reddedildi: yol çalışma dizini dışında (${args.path})` };
  }
  if (HASSAS_DOSYA.test(args.path)) {
    return { ok: false, error: `okuma reddedildi: hassas dosya (${args.path})` };
  }
  if (!insideCwd(args.path)) {
    return { ok: false, error: `okuma reddedildi: yol çalışma dizini dışında (${args.path})` };
  }
  const content = await readFile(path.resolve(getCwd(), args.path), 'utf8');
  if (content.length > READ_LIMIT_BYTES) {
    return {
      ok: true,
      content: `${content.slice(0, READ_LIMIT_BYTES)}\n… [kırpıldı: dosya ${content.length} karakter]`,
    };
  }
  return { ok: true, content };
}

async function writeFileTool(args: z.infer<typeof writeFileArgs>): Promise<ToolResult> {
  if (HASSAS_DOSYA.test(args.path)) {
    return { ok: false, error: `yazma reddedildi: hassas dosya (${args.path})` };
  }
  if (!insideCwd(args.path)) {
    return { ok: false, error: `yazma reddedildi: yol çalışma dizini dışında (${args.path})` };
  }
  const target = path.resolve(getCwd(), args.path);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, args.content, 'utf8');
  return { ok: true, content: `yazıldı: ${path.relative(getCwd(), target)} (${args.content.length} karakter)` };
}

async function listDirTool(args: z.infer<typeof listDirArgs>): Promise<ToolResult> {
  if (!insideCwd(args.path)) {
    return { ok: false, error: `listeleme reddedildi: yol çalışma dizini dışında (${args.path})` };
  }
  const entries = await readdir(path.resolve(getCwd(), args.path), { withFileTypes: true });
  const lines = entries
    .map((entry) => (entry.isDirectory() ? `${entry.name}/` : entry.name))
    .sort((a, b) => a.localeCompare(b));
  return { ok: true, content: lines.join('\n') || '(boş klasör)' };
}

async function runCommandTool(args: z.infer<typeof runCommandArgs>): Promise<ToolResult> {
  const split = toArgv(args.command);
  if ('error' in split) {
    return { ok: false, error: split.error };
  }
  const checked = checkArgv(split.argv);
  if ('error' in checked) {
    return { ok: false, error: checked.error };
  }
  const [command, ...rest] = checked.argv;
  if (!command) {
    return { ok: false, error: 'boş komut' };
  }
  try {
    const { stdout, stderr } = await run(command, rest, {
      cwd: getCwd(),
      timeout: COMMAND_TIMEOUT_MS,
      maxBuffer: 4 * 1024 * 1024,
    });
    const combined = [stdout, stderr].filter((part) => part.trim() !== '').join('\n--- stderr ---\n').trim();
    const clipped =
      combined.length > OUTPUT_LIMIT_CHARS
        ? `${combined.slice(0, OUTPUT_LIMIT_CHARS)}\n… [kırpıldı: ${combined.length} karakter]`
        : combined;
    return { ok: true, content: clipped || '(çıktı yok)' };
  } catch (error) {
    const detail = error as { stdout?: string; stderr?: string; code?: number | string; killed?: boolean };
    if (detail.code === 'ENOENT') {
      return { ok: false, error: `komut bulunamadı: ${command} (PATH'te yok)` };
    }
    if (detail.killed) {
      return { ok: false, error: `komut zaman aşımına uğradı (${COMMAND_TIMEOUT_MS}ms)` };
    }
    const output = `${detail.stdout ?? ''}${detail.stderr ?? ''}`.trim();
    return { ok: false, error: `komut başarısız (çıkış ${detail.code ?? '?'}): ${output.slice(0, 1_000) || 'çıktı yok'}` };
  }
}

// ---------------------------------------------------------------- dispatch

export async function dispatch(call: ToolCall): Promise<ToolResult> {
  let raw: unknown;
  try {
    raw = JSON.parse(call.argumentsJson || '{}');
  } catch {
    return { ok: false, error: `argüman geçerli JSON değil: ${call.argumentsJson.slice(0, 200)}` };
  }

  try {
    switch (call.name) {
      case 'read_file': {
        const parsed = readFileArgs.safeParse(raw);
        return parsed.success ? await readFileTool(parsed.data) : { ok: false, error: `geçersiz argüman: ${parsed.error.issues[0]?.message ?? 'şema uyuşmadı'}` };
      }
      case 'write_file': {
        const parsed = writeFileArgs.safeParse(raw);
        return parsed.success ? await writeFileTool(parsed.data) : { ok: false, error: `geçersiz argüman: ${parsed.error.issues[0]?.message ?? 'şema uyuşmadı'}` };
      }
      case 'list_dir': {
        const parsed = listDirArgs.safeParse(raw);
        return parsed.success ? await listDirTool(parsed.data) : { ok: false, error: `geçersiz argüman: ${parsed.error.issues[0]?.message ?? 'şema uyuşmadı'}` };
      }
      case 'run_command': {
        const parsed = runCommandArgs.safeParse(raw);
        return parsed.success ? await runCommandTool(parsed.data) : { ok: false, error: `geçersiz argüman: ${parsed.error.issues[0]?.message ?? 'şema uyuşmadı'}` };
      }
      default:
        return { ok: false, error: `bilinmeyen araç: ${call.name}` };
    }
  } catch (error) {
    // Beklenmeyen hata da modele metin olarak döner; döngü çökmez.
    return { ok: false, error: `araç hatası: ${error instanceof Error ? error.message : String(error)}` };
  }
}
