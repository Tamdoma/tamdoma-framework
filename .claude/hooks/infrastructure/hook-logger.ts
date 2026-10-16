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
import { appendLedgerLine } from './block-ledger';
import type { HookBlockRecord } from './block-ledger';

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
 * Untruncated BLOCK line for a ledger diagnostic.
 */
export function blockLine(code: string, message: string, meta?: Record<string, unknown>): string {
  return `[tamdoma][BLOCK][${code}] ${message}${meta ? ' ' + JSON.stringify(meta) : ''}`;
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

export function frontmatterParseWarning(path: string, reason: string): DiagnosticEntry {
  return {
    code: 'frontmatter-parse-failed',
    message: 'Could not parse frontmatter; using fallback',
    meta: { path, reason }
  };
}

export function formatFrontmatterParseWarning(path: string, reason: string): string {
  const warning = frontmatterParseWarning(path, reason);
  return `[tamdoma][WARN][${warning.code}] ${warning.message} ${kv(warning.meta)}`;
}

export function emitFrontmatterParseWarning(path: string, reason: string): void {
  const warning = frontmatterParseWarning(path, reason);
  emit('WARN', warning.code, warning.message, warning.meta);
}

/**
 * Emit a verbose multi-line message (only if VERBOSE mode is enabled).
 */
export function emitVerbose(title: string, lines: string[]): void {
  if (!VERBOSE) return;
  console.error(`[tamdoma][VERBOSE] ${title}`);
  lines.forEach(line => { console.error(`  ${line}`); });
}

// ============================================================================
// HOOK PROTOCOL HELPERS
// ============================================================================

type RawHookStdin = Record<string, unknown>;

interface SelectedHookField {
  name: string;
  value: unknown;
}

export type RequiredHookStdinResult =
  | { ok: true; data: HookStdinData }
  | { ok: false; error: Error };

export type HookStdinReadResult =
  | { ok: true; data: HookStdinData }
  | { ok: false; error: Error; raw: RawHookStdin | null };

function firstString(values: unknown[]): string {
  return values.find((value): value is string => typeof value === 'string' && Boolean(value)) ?? '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function firstRecord(values: unknown[]): Record<string, unknown> {
  return values.find(isRecord) ?? {};
}

function selectHookField(data: RawHookStdin, names: string[]): SelectedHookField | null {
  const name = names.find((candidate) => Object.prototype.hasOwnProperty.call(data, candidate));
  return name ? { name, value: data[name] } : null;
}

function requiredToolName(data: RawHookStdin): string {
  const selected = selectHookField(data, ['tool_name', 'toolName', 'tool']);
  if (!selected || typeof selected.value !== 'string' || selected.value.trim().length === 0) {
    throw new TypeError(`Hook stdin tool name (${selected?.name ?? 'tool_name/toolName/tool'}) must be a non-empty string`);
  }
  return selected.value;
}

function requiredToolInput(data: RawHookStdin): Record<string, unknown> {
  const selected = selectHookField(data, ['tool_input', 'toolInput', 'input']);
  if (!selected || !isRecord(selected.value)) {
    throw new TypeError(`Hook stdin tool input (${selected?.name ?? 'tool_input/toolInput/input'}) must be an object`);
  }
  return selected.value;
}

function parseRawHookStdin(input: string): RawHookStdin {
  const parsed: unknown = JSON.parse(input);
  if (!isRecord(parsed)) throw new TypeError('Hook stdin root must be an object');
  return parsed;
}

function hookStdinData(
  data: RawHookStdin,
  toolName: string,
  toolInput: Record<string, unknown>
): HookStdinData {
  const rawSessionId = data.session_id;
  if (rawSessionId !== undefined && (typeof rawSessionId !== 'string' || rawSessionId.trim().length === 0)) {
    throw new TypeError('Hook stdin session_id must be a non-empty string when provided');
  }
  return {
    toolName,
    toolInput,
    toolOutput: firstString([
      data.tool_output,
      data.toolOutput,
      data.output,
      data.result,
      typeof data.tool_response === 'string' ? data.tool_response : JSON.stringify(data.tool_response)
    ]),
    sessionId: typeof rawSessionId === 'string' ? rawSessionId : null,
    cwd: typeof data.cwd === 'string' && data.cwd ? data.cwd : null,
    agentId: firstString([data.agent_id, data.agentId]) || null,
    agentType: firstString([data.agent_type, data.agentType]) || null,
    raw: data
  };
}

function parseHookStdin(input: string): HookStdinData {
  const data = parseRawHookStdin(input);
  return hookStdinData(
    data,
    firstString([data.tool_name, data.toolName, data.tool]),
    firstRecord([data.tool_input, data.toolInput, data.input])
  );
}

function parseRequiredHookStdin(input: string): HookStdinData {
  const data = parseRawHookStdin(input);
  return hookStdinData(data, requiredToolName(data), requiredToolInput(data));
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

export async function readHookStdinJsonResult(): Promise<HookStdinReadResult> {
  let raw: RawHookStdin | null = null;
  try {
    raw = parseRawHookStdin(await readHookStdin());
    return {
      ok: true,
      data: hookStdinData(
        raw,
        firstString([raw.tool_name, raw.toolName, raw.tool]),
        firstRecord([raw.tool_input, raw.toolInput, raw.input])
      )
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error : new Error(String(error)),
      raw
    };
  }
}

export async function readRequiredHookStdinJson(): Promise<RequiredHookStdinResult> {
  try {
    return { ok: true, data: parseRequiredHookStdin(await readHookStdin()) };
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
 * Exit hook blocking the operation after appending its block-ledger line.
 */
export function exitBlock(record: HookBlockRecord, message?: string): never {
  const write = appendLedgerLine(process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), { source: 'hook', ...record });
  if (!write.ok) console.error(`[tamdoma][ERROR][block-ledger-write-failed] path=${write.path ?? 'unresolved'} error=${write.error}`);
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
