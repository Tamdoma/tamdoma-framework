/**
 * SCAN - the single transcript and ledger reader for the stop census (and the
 * reader step-bench imports). One pass per JSONL file, cheap line filters
 * before any JSON.parse: the live transcript corpus is ~12 GB, mostly user
 * rows carrying tool output. A transcript stop counts only from a hook-refusal
 * envelope (a tool_result hook error or a non-tool hook block), never Bash
 * output or an echo.
 */

import * as fs from 'node:fs';

export interface ScanStop {
  code: string;
  sessionId: string;
  ts: string;
  toolUseId: string | null;
  file: string;
}

export interface ScanDispatch {
  skill: string;
  args: string;
  ts: string;
  sessionId: string;
  toolUseId: string;
}

export type ScanRow =
  | { kind: 'stop'; ts: string; source: 'hook'; code: string; session: string | null; attempt: string | null; ledgerFile: string }
  // attempt is never present on non-hook rows; the phantom optional keeps
  // the union admitting .attempt so narrowing-free reads typecheck.
  | { kind: 'non-hook'; ts: string; nonHookKind: string; ledgerFile: string; attempt?: never };

export interface SessionScan {
  stops: ScanStop[];
  dispatches: ScanDispatch[];
  cwd: string | null;
  firstTs: string | null;
  lastTs: string | null;
  tokens: { output: number; cacheRead: number; cacheCreation: number };
  costUSD: number;
  versions: string[];
}

// ---------------------------------------------------------------------------
// Cheap line extraction. One structure-aware pass per line tracks JSON depth
// and string state, so only true top-level keys match: a nested key inside
// the row's message object or inside quoted content is never read as the row
// field. Transcript rows are compact JSON, so keys sit in "<key>":" form.
// ---------------------------------------------------------------------------

interface RowFields {
  type: string | null;
  ts: string | null;
  cwd: string | null;
  sessionId: string | null;
  version: string | null;
}

function rowFields(line: string): RowFields {
  const fields: { type: string | null; ts: string | null; cwd: string | null; sessionId: string | null; version: string | null } = {
    type: null,
    ts: null,
    cwd: null,
    sessionId: null,
    version: null,
  };
  let inString: boolean = false;
  let depth: number = 0;
  let i: number = 0;
  const end: number = line.length;
  while (i < end) {
    const ch: string = line[i];
    if (inString) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '"') inString = false;
      i += 1;
      continue;
    }
    if (ch === '"') {
      if (depth === 1) {
        const rest: string = line.slice(i);
        let marker: string | null = null;
        let key: 'type' | 'ts' | 'cwd' | 'sessionId' | 'version' | null = null;
        if (rest.startsWith('"type":"')) { marker = '"type":"'; key = 'type'; }
        else if (rest.startsWith('"timestamp":"')) { marker = '"timestamp":"'; key = 'ts'; }
        else if (rest.startsWith('"cwd":"')) { marker = '"cwd":"'; key = 'cwd'; }
        else if (rest.startsWith('"sessionId":"')) { marker = '"sessionId":"'; key = 'sessionId'; }
        else if (rest.startsWith('"version":"')) { marker = '"version":"'; key = 'version'; }
        if (marker !== null && key !== null) {
          const start: number = i + marker.length;
          let j: number = start;
          while (j < end && (line[j] !== '"' || line[j - 1] === '\\')) j += 1;
          fields[key] = line.slice(start, j);
          i = j + 1;
          continue;
        }
      }
      inString = true;
      i += 1;
      continue;
    }
    if (ch === '{' || ch === '[') depth += 1;
    else if (ch === '}' || ch === ']') depth -= 1;
    i += 1;
  }
  return fields;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function textOfContent(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (isRecord(part) && typeof part.text === 'string' ? part.text : ''))
      .join('\n');
  }
  return '';
}

// The first [tamdoma][BLOCK][<code>] bracket and the optional second bracket
// (the log-route sub-code).
const BLOCK_BRACKET: RegExp = /\[tamdoma\]\[BLOCK\]\[([^\]]+)\](?:\[([^\]]+)\])?/;

function bracketCodes(text: string): { first: string; second: string | null } | null {
  const match: RegExpMatchArray | null = text.match(BLOCK_BRACKET);
  if (match === null) return null;
  return { first: match[1], second: match[2] ?? null };
}

const HOOK_ERROR_PREFIX: RegExp = /^(?:PreToolUse|PostToolUse):(\S+) hook error:/;
const SYSTEM_BLOCK_PREFIX: RegExp = /^(UserPromptExpansion|Stop|SubagentStop) operation blocked by hook:/;

function hookEnvelopeCode(text: string): string | null {
  if (!HOOK_ERROR_PREFIX.test(text)) return null;
  const codes: { first: string; second: string | null } | null = bracketCodes(text);
  if (codes === null) return null;
  return codes.first === 'log-route' && codes.second !== null ? codes.second : codes.first;
}

function systemBlockCode(text: string): string | null {
  const match: RegExpMatchArray | null = text.match(SYSTEM_BLOCK_PREFIX);
  if (match === null) return null;
  const codes: { first: string; second: string | null } | null = bracketCodes(text);
  if (codes !== null) return codes.first === 'log-route' && codes.second !== null ? codes.second : codes.first;
  const event: string = match[1].toLowerCase();
  return event + '-hook-block';
}

// ---------------------------------------------------------------------------
// Transcript scan
// ---------------------------------------------------------------------------

export function scanSessionFile(file: string): SessionScan {
  const stops: ScanStop[] = [];
  const dispatches: ScanDispatch[] = [];
  const seenStopsByToolUse: Set<string> = new Set();
  const seenStopsBySessionTs: Set<string> = new Set();
  const seenDispatches: Set<string> = new Set();
  // Usage snapshots inside one message id are cumulative: the last row in
  // file order is the message's final count. Identical replays overwrite
  // with equal values, so replayed messages still count once.
  const usageByMessage: Map<string, { output: number; cacheRead: number; cacheCreation: number }> = new Map();
  let cwd: string | null = null;
  let firstMs: number | null = null;
  let lastMs: number | null = null;
  let firstTs: string | null = null;
  let lastTs: string | null = null;
  let costUSD: number = 0;
  const versions: string[] = [];

  const content: string = fs.readFileSync(file, 'utf8');
  for (const line of content.split('\n')) {
    if (line.length === 0) continue;
    const fields: RowFields = rowFields(line);
    // every row type counts (attachment and api-request rows carry version
    // too): collect distinct values in first-seen order before the type filter.
    if (fields.version !== null && !versions.includes(fields.version)) versions.push(fields.version);
    // the measured window spans every timestamped row regardless of type:
    // queue-operation rows precede the first user/assistant row and start it.
    const ts: string | null = fields.ts;
    if (ts !== null) {
      const ms: number = Date.parse(ts);
      if (!Number.isNaN(ms)) {
        if (firstMs === null || ms < firstMs) { firstMs = ms; firstTs = ts; }
        if (lastMs === null || ms > lastMs) { lastMs = ms; lastTs = ts; }
      }
    }
    const type: string | null = fields.type;
    if (type !== 'user' && type !== 'assistant' && type !== 'system' && type !== 'cost-state') continue;

    const sessionId: string | null = fields.sessionId;
    if (cwd === null && fields.cwd !== null) cwd = fields.cwd;

    const parseCandidate: boolean =
      (type === 'user' && line.includes('hook error:')) ||
      (type === 'system' && line.includes('operation blocked by hook:')) ||
      (type === 'assistant' && (line.includes('"name":"Skill"') || line.includes('"usage":'))) ||
      type === 'cost-state';
    if (!parseCandidate) continue;

    let row: unknown;
    try {
      row = JSON.parse(line);
    } catch {
      continue; // a truncated tail line of a live file; nothing to recover
    }
    if (!isRecord(row)) continue;
    const rawMessage: unknown = row.message;

    if (type === 'cost-state') {
      if (typeof row.totalCostUSD === 'number' && row.totalCostUSD > costUSD) costUSD = row.totalCostUSD;
      continue;
    }

    if (type !== 'system' && !isRecord(rawMessage)) continue;
    const message: Record<string, unknown> = isRecord(rawMessage) ? rawMessage : {};

    if (type === 'user') {
      if (!Array.isArray(message.content)) continue;
      const sid: string = sessionId ?? '';
      for (const entry of message.content) {
        if (!isRecord(entry)) continue;
        if (entry.type !== 'tool_result' || entry.is_error !== true) continue;
        const text: string = textOfContent(entry.content);
        if (!HOOK_ERROR_PREFIX.test(text)) continue;
        const code: string | null = hookEnvelopeCode(text);
        if (code === null) continue;
        const toolUseId: string | null = typeof entry.tool_use_id === 'string' ? entry.tool_use_id : null;
        if (toolUseId !== null) {
          const key: string = toolUseId + '' + code;
          if (seenStopsByToolUse.has(key)) continue;
          seenStopsByToolUse.add(key);
        } else {
          const key: string = sid + '' + code + '' + (ts ?? '');
          if (seenStopsBySessionTs.has(key)) continue;
          seenStopsBySessionTs.add(key);
        }
        stops.push({ code, sessionId: sid, ts: ts ?? '', toolUseId, file });
      }
      continue;
    }

    if (type === 'system') {
      if (row.subtype !== 'informational' || typeof row.content !== 'string') continue;
      const code: string | null = systemBlockCode(row.content);
      if (code === null) continue;
      const sid: string = sessionId ?? '';
      const key: string = sid + '' + code + '' + (ts ?? '');
      if (seenStopsBySessionTs.has(key)) continue;
      seenStopsBySessionTs.add(key);
      stops.push({ code, sessionId: sid, ts: ts ?? '', toolUseId: null, file });
      continue;
    }

    // assistant rows: Skill dispatches and per-message usage
    if (Array.isArray(message.content)) {
      for (const entry of message.content) {
        if (!isRecord(entry)) continue;
        if (entry.type !== 'tool_use' || entry.name !== 'Skill') continue;
        if (typeof entry.id !== 'string' || seenDispatches.has(entry.id)) continue;
        seenDispatches.add(entry.id);
        const input: unknown = entry.input;
        if (!isRecord(input) || typeof input.skill !== 'string') continue;
        dispatches.push({
          skill: input.skill,
          args: typeof input.args === 'string' ? input.args : '',
          ts: ts ?? '',
          sessionId: sessionId ?? '',
          toolUseId: entry.id,
        });
      }
    }
    if (typeof message.id === 'string' && isRecord(message.usage)) {
      const usage: Record<string, unknown> = message.usage;
      usageByMessage.set(message.id, {
        output: typeof usage.output_tokens === 'number' ? usage.output_tokens : 0,
        cacheRead: typeof usage.cache_read_input_tokens === 'number' ? usage.cache_read_input_tokens : 0,
        cacheCreation: typeof usage.cache_creation_input_tokens === 'number' ? usage.cache_creation_input_tokens : 0,
      });
    }
  }

  const tokens: { output: number; cacheRead: number; cacheCreation: number } = { output: 0, cacheRead: 0, cacheCreation: 0 };
  for (const usage of usageByMessage.values()) {
    tokens.output += usage.output;
    tokens.cacheRead += usage.cacheRead;
    tokens.cacheCreation += usage.cacheCreation;
  }

  return { stops, dispatches, cwd, firstTs, lastTs, tokens, costUSD, versions };
}

// ---------------------------------------------------------------------------
// Ledger scan
// ---------------------------------------------------------------------------

// spec-path rows written before post-block-ledger-codes resolve by disjoint
// diagnostic substring families, in declaration order.
const SPEC_PATH_FAMILIES: ReadonlyArray<{ substrings: readonly string[]; code: string }> = [
  { substrings: ['Path traversal segment ".."'], code: 'spec-path-traversal' },
  { substrings: ['Cross-workspace write targets'], code: 'spec-path-cross-workspace' },
  { substrings: ['Workspace runtime path targets', 'while no workspace is active'], code: 'spec-path-no-active-workspace' },
  { substrings: ['Malformed framework-owned'], code: 'spec-path-framework-owned' },
  { substrings: ['Malformed structured'], code: 'spec-path-malformed' },
  { substrings: ['Malformed workspace runtime namespace'], code: 'spec-path-malformed' },
  { substrings: ['Known structured-path typo'], code: 'spec-path-malformed' },
  { substrings: ['Category-first workspace runtime layout'], code: 'spec-path-malformed' },
  { substrings: ['Unregistered category'], code: 'spec-path-unregistered-category' },
];

function ledgerError(file: string, detail: string): Error {
  return new Error('scanLedgerFile: unresolvable hook row in ' + file + ': ' + detail);
}

function resolveLedgerCode(row: Record<string, unknown>, file: string): string {
  const diagnostic: string = typeof row.diagnostic === 'string' ? row.diagnostic : '';
  const code: unknown = row.code;
  if (code === 'spec-path') {
    for (const family of SPEC_PATH_FAMILIES) {
      if (family.substrings.every((substring) => diagnostic.includes(substring))) return family.code;
    }
    throw ledgerError(file, 'spec-path row matches no message family');
  }
  if (code === 'orchestrator-work') {
    const codes: { first: string; second: string | null } | null = bracketCodes(diagnostic);
    return codes === null ? 'orchestrator-work' : codes.first;
  }
  if (code === 'log-route') {
    const codes: { first: string; second: string | null } | null = bracketCodes(diagnostic);
    if (codes !== null && codes.second !== null) return codes.second;
    return 'log-route';
  }
  if (typeof code === 'string') return code;
  if (code === null || code === undefined) {
    const codes: { first: string; second: string | null } | null = bracketCodes(diagnostic);
    if (codes !== null) return codes.first;
    throw ledgerError(file, 'hook row with null code carries no bracket code in diagnostic');
  }
  throw ledgerError(file, 'hook row code is neither a string nor null');
}

export function scanLedgerFile(file: string): ScanRow[] {
  const rows: ScanRow[] = [];
  const content: string = fs.readFileSync(file, 'utf8');
  for (const line of content.split('\n')) {
    if (line.trim().length === 0) continue;
    let row: unknown;
    try {
      row = JSON.parse(line);
    } catch (error) {
      throw ledgerError(file, 'line is not valid JSON: ' + (error instanceof Error ? error.message : String(error)));
    }
    if (!isRecord(row)) throw ledgerError(file, 'line is not a JSON object');
    if (row.test_run !== null && row.test_run !== undefined) continue;
    if (typeof row.ts !== 'string' || row.ts.length === 0) {
      throw ledgerError(file, 'row is missing its timestamp');
    }
    if (typeof row.source !== 'string' || row.source.length === 0) {
      throw ledgerError(file, 'row is missing its source');
    }
    if (row.source !== 'hook') {
      rows.push({
        kind: 'non-hook',
        ts: row.ts,
        nonHookKind: typeof row.kind === 'string' ? row.kind : 'unclassed',
        ledgerFile: file,
      });
      continue;
    }
    rows.push({
      kind: 'stop',
      ts: row.ts,
      source: 'hook',
      code: resolveLedgerCode(row, file),
      session: typeof row.session === 'string' ? row.session : null,
      attempt: typeof row.attempt === 'string' ? row.attempt : null,
      ledgerFile: file,
    });
  }
  return rows;
}
