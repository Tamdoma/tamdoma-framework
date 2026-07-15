#!/usr/bin/env bun
/**
 * HOOK LOGGER - Compact, structured logging for hooks
 *
 * Replaces large box-drawing banners with compact one-liners.
 * Format: [tamdoma][LEVEL][code] message key=value key2=value2
 *
 * Configuration (env vars):
 * - TAMDOMA_HOOK_MAX_CHARS: Max chars per log line (default: 260)
 * - TAMDOMA_HOOKS_VERBOSE: Set to '1' for full verbose output
 */

import type { LogLevel, HookEventName, HookStdinData, RuleResult, DiagnosticEntry, HookOutput } from '../types';

export const MAX_CHARS: number = Number(process.env.TAMDOMA_HOOK_MAX_CHARS ?? 260);
export const VERBOSE: boolean = process.env.TAMDOMA_HOOKS_VERBOSE === '1';

/**
 * Truncate a string with ellipsis if it exceeds max length.
 */
export function trunc(value: unknown, max: number = MAX_CHARS): string {
  const s = String(value ?? '');
  return s.length <= max ? s : s.slice(0, max - 1) + '…';
}

/**
 * Format key-value pairs for log output.
 */
export function kv(meta: Record<string, unknown> | undefined | null): string {
  if (!meta) return '';
  return Object.entries(meta)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}=${trunc(v, 80)}`)
    .join(' ');
}

/**
 * Emit a compact log message.
 * Uses stderr for BLOCK/ERROR, stdout for INFO/NOTICE/WARN.
 */
export function emit(level: LogLevel, code: string, message: string, meta?: Record<string, unknown>): void {
  const kvStr = kv(meta);
  const line = `[tamdoma][${level}][${code}] ${message}${kvStr ? ' ' + kvStr : ''}`;
  const output = (level === 'BLOCK' || level === 'ERROR') ? console.error : console.log;
  output(trunc(line, MAX_CHARS));
}

/**
 * Emit a verbose multi-line message (only if VERBOSE mode is enabled).
 */
export function emitVerbose(title: string, lines: string[]): void {
  if (!VERBOSE) return;
  console.error(`[tamdoma][VERBOSE] ${title}`);
  lines.forEach(line => console.error(`  ${line}`));
}

// ============================================================================
// HOOK PROTOCOL HELPERS
// ============================================================================

type RawHookStdin = Record<string, unknown> & {
  tool_name?: string;
  toolName?: string;
  tool?: string;
  tool_input?: Record<string, unknown>;
  toolInput?: Record<string, unknown>;
  input?: Record<string, unknown>;
  tool_output?: string;
  toolOutput?: string;
  output?: string;
  result?: string;
};

export type RequiredHookStdinResult =
  | { ok: true; data: HookStdinData }
  | { ok: false; error: Error };

function firstString(values: Array<string | undefined>): string {
  return values.find((value): value is string => Boolean(value)) ?? '';
}

function firstRecord(values: Array<Record<string, unknown> | undefined>): Record<string, unknown> {
  return values.find((value): value is Record<string, unknown> => Boolean(value)) ?? {};
}

function parseHookStdin(input: string): HookStdinData {
  const data = JSON.parse(input) as RawHookStdin;
  return {
    toolName: firstString([data.tool_name, data.toolName, data.tool]),
    toolInput: firstRecord([data.tool_input, data.toolInput, data.input]),
    toolOutput: firstString([data.tool_output, data.toolOutput, data.output, data.result]),
    raw: data
  };
}

async function readHookStdin(): Promise<string> {
  let input = '';
  for await (const chunk of process.stdin) {
    input += chunk;
  }
  return input;
}

/**
 * Reads and parses JSON from stdin (Claude Code hook protocol).
 */
export async function readHookStdinJson(): Promise<HookStdinData | null> {
  try {
    return parseHookStdin(await readHookStdin());
  } catch {
    return null;
  }
}

export async function readRequiredHookStdinJson(): Promise<RequiredHookStdinResult> {
  try {
    return { ok: true, data: parseHookStdin(await readHookStdin()) };
  } catch (error) {
    return { ok: false, error: error as Error };
  }
}

/**
 * Writes canonical hookSpecificOutput JSON to stdout.
 */
export function writeHookSpecificOutput(
  hookEventName: HookEventName,
  payload: {
    permissionDecision?: string;
    updatedInput?: Record<string, unknown>;
    additionalContext?: string;
  },
  systemMessage?: string
): void {
  const output: HookOutput = {
    ...(systemMessage ? { systemMessage } : {}),
    hookSpecificOutput: {
      hookEventName,
      ...payload
    }
  };
  console.log(JSON.stringify(output));
}

/**
 * Exit hook allowing the operation.
 */
export function exitAllow(): never {
  process.exit(0);
}

/**
 * Exit hook blocking the operation.
 */
export function exitBlock(message?: string): never {
  if (message) console.error(message);
  process.exit(2);
}

// ============================================================================
// ENFORCEMENT RULE HELPERS
// ============================================================================

/**
 * Factory to create a standard rule result object.
 */
export function makeRuleResult(): RuleResult {
  return { blocks: [], warnings: [], notices: [], updatedInput: null };
}

function diagnosticEntry(code: string, message: string, meta: Record<string, unknown>): DiagnosticEntry {
  return Object.keys(meta).length > 0
    ? { code, message, meta }
    : { code, message };
}

/**
 * Emit BLOCK and push to result.blocks in one call.
 */
export function pushBlock(result: RuleResult, code: string, message: string, meta: Record<string, unknown> = {}): void {
  emit('BLOCK', code, message, meta);
  result.blocks.push(diagnosticEntry(code, message, meta));
}

/**
 * Emit WARN and push to result.warnings in one call.
 */
export function pushWarn(result: RuleResult, code: string, message: string, meta: Record<string, unknown> = {}): void {
  emit('WARN', code, message, meta);
  result.warnings.push(diagnosticEntry(code, message, meta));
}

/**
 * Emit NOTICE and push to result.notices in one call.
 */
export function pushNotice(result: RuleResult, code: string, message: string, meta: Record<string, unknown> = {}): void {
  emit('NOTICE', code, message, meta);
  result.notices.push(diagnosticEntry(code, message, meta));
}
