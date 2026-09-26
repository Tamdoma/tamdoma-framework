import * as os from 'os';
import * as path from 'path';

export const BROWSER_POLICY_CODE = 'browser-path-policy';
export const CANONICAL_BROWSER_REPLACEMENT = 'connectors/browser-automation or browser_packs:';

export type BrowserPolicyAllowance =
  | 'browser-core-script'
  | 'browser-core-adapter'
  | 'playwright-install'
  | 'playwright-package-script'
  | 'browser-core-skill'
  | 'user-browser-tool';

export type BrowserPolicyViolationKind =
  | 'raw-browser-core'
  | 'browser-engine'
  | 'chrome-debug-launch'
  | 'ua-spoof-fetch'
  | 'personal-browser-mcp'
  | 'browser-mcp-registration'
  | 'browser-skill'
  | 'relay-browser-path';

export type BrowserPolicyDecision =
  | { status: 'unrelated' }
  | { status: 'allowed'; allowance: BrowserPolicyAllowance }
  | {
      status: 'warned';
      code: typeof BROWSER_POLICY_CODE;
      violationKind: BrowserPolicyViolationKind;
      replacement: typeof CANONICAL_BROWSER_REPLACEMENT;
    }
  | {
      status: 'blocked';
      code: typeof BROWSER_POLICY_CODE;
      violationKind: BrowserPolicyViolationKind;
      replacement: typeof CANONICAL_BROWSER_REPLACEMENT;
    };

export interface BrowserMcpRecord {
  name: string;
  description: string;
  command: string;
  args: readonly string[];
  url: string;
}

export interface StaticBrowserPolicyViolation {
  violationKind: BrowserPolicyViolationKind;
  expectedReplacement: string;
}

export interface HeredocDelimiter {
  delimiter: string;
  stripTabs: boolean;
}

export interface HeredocMarker extends HeredocDelimiter {
  end: number;
}

export interface HeredocBody {
  content: string;
  end: number;
}

export interface HeredocWordPart {
  value: string;
  end: number;
}

export interface HeredocLine {
  value: string;
  end: number;
}

const UNRELATED_DECISION: BrowserPolicyDecision = { status: 'unrelated' };
const COMMAND_TOKEN = String.raw`(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\s;&|]+)`;
const TRAILING_ARGUMENTS = String.raw`(?:\s+${COMMAND_TOKEN})*`;

const APPROVED_COMMANDS: readonly [BrowserPolicyAllowance, RegExp][] = [
  ['browser-core-script', new RegExp(String.raw`^\s*bun\s+run\s+browser-core:[a-z0-9:_-]+${TRAILING_ARGUMENTS}\s*$`, 'i')],
  ['playwright-install', /^\s*npx\s+playwright\s+install(?:\s+--with-deps)?\s*$/i],
  ['playwright-package-script', new RegExp(String.raw`^\s*npm\s+run\s+test:e2e(?:[:a-z0-9_-]*)?${TRAILING_ARGUMENTS}\s*$`, 'i')],
];

const SHELL_COMMAND_BOUNDARY = String.raw`(?:^|(?:&&|\|\||[;|])\s*)`;
const PACKAGE_RUNNER_PREFIX = String.raw`(?:(?:npx|bunx)(?:\s+(?:--yes|-y))?\s+|pnpm\s+dlx\s+|bun\s+x\s+|(?:npm|pnpm)\s+exec(?:\s+--)?\s+|yarn\s+(?:dlx|exec)\s+|yarn\s+|(?:\.?[\\/])?node_modules[\\/]\.bin[\\/])?`;
const PACKAGE_VERSION = String.raw`(?:@[^\s;&|]+)?`;
const PLAYWRIGHT_CLI_PATTERN = new RegExp(String.raw`${SHELL_COMMAND_BOUNDARY}${PACKAGE_RUNNER_PREFIX}playwright(?:\.cmd)?${PACKAGE_VERSION}\s+[^\s;&|]+`, 'i');
const PUPPETEER_CLI_PATTERN = new RegExp(String.raw`${SHELL_COMMAND_BOUNDARY}${PACKAGE_RUNNER_PREFIX}puppeteer(?:\.cmd)?${PACKAGE_VERSION}(?:\s|$)`, 'i');
const INLINE_BROWSER_ENGINE_PATTERN = /(?:\brequire\s*\(\s*['"](?:@playwright\/test|playwright(?:-core)?|puppeteer(?:-core)?)['"]|\bfrom\s+['"](?:@playwright\/test|playwright(?:-core)?|puppeteer(?:-core)?)['"]|\bimport\s*\(\s*['"](?:@playwright\/test|playwright(?:-core)?|puppeteer(?:-core)?)['"])/i;
const CHROME_EXECUTABLE_NAME = String.raw`(?:google-chrome(?:-stable)?|chrome|chromium(?:-browser)?|brave(?:-browser)?|msedge|microsoft-edge|vivaldi)`;
const CHROME_LAUNCH_PATTERN = new RegExp(String.raw`^\s*(?:&\s+)?(?:[A-Za-z_][A-Za-z0-9_]*=\S+\s+)*("(?:[^"]*[\\/])?${CHROME_EXECUTABLE_NAME}(?:\.exe)?"|'(?:[^']*[\\/])?${CHROME_EXECUTABLE_NAME}(?:\.exe)?'|(?:[^\s;&|]*[\\/])?${CHROME_EXECUTABLE_NAME}(?:\.exe)?)(?=\s|$)`, 'i');
const REMOTE_DEBUGGING_PATTERN = /--remote-debugging-port(?:=|\s+)/i;
const BROWSER_CORE_PATH_PATTERN = /(?:^|[\\/])(?:\.claude[\\/])?browser-core[\\/]/i;
const BROWSER_MCP_ADD_PATTERN = /\b(?:claude|codex)\s+mcp\s+add\b[^\r\n]*(?:browser|chrome|playwright|puppeteer|\bcdp\b)/i;
const FETCH_EXECUTABLE_PATTERN = /^\s*(?:&\s+)?(?:curl|wget|Invoke-WebRequest|iwr)(?:\.exe)?(?=\s|$)/i;
const BROWSER_UA_SIGNATURE_PATTERN = /(?:Mozilla\/|Chrome\/|Safari\/|Gecko\/|Edg\/)/i;
const USER_AGENT_VALUE_PATTERNS = [
  /(?:^|\s)(?:-A|--user-agent|-UserAgent)(?:\s+|=)(?:"([^"]*)"|'([^']*)'|([^\s;&|]+))/ig,
  /(?:^|\s)-H(?:\s+|=)(?:"User-Agent:\s*([^"]*)"|'User-Agent:\s*([^']*)'|User-Agent:\s*([^\s;&|]+))/ig,
];
const BROWSER_TOKEN_PATTERN = /(?:^|[-:])(browser|chrome|playwright|puppeteer|cdp)(?:$|[-:])/i;
const USER_BROWSER_SKILLS = new Set(['chrome-cdp', 'claude-in-chrome']);
const PERSONAL_BROWSER_MCP_TOOL_PATTERN = /^mcp__claude-in-chrome__.+$/;
const BROWSER_CORE_SKILLS = new Set(['browser-core']);

const STATIC_RAW_BROWSER_CORE_PATTERN = /node\s+.*browser-core(?:[\\/].*scripts[\\/].*browser-core\.mjs|\.mjs)/i;
const STATIC_PUPPETEER_PATTERN = /require\(['"]puppeteer/i;
const STATIC_PLAYWRIGHT_PATTERN = /import\s+.*playwright/i;
const RELAY_PATH_PATTERN = /\.claude[\\/]services[\\/]browser-automation/i;

const GIT_TOPLEVEL_PREFIX = '$(git rev-parse --show-toplevel)';
const BROWSER_CORE_TOKEN_PATTERN = /browser-core(?:\.mjs|[\\/])/i;

function allowed(allowance: BrowserPolicyAllowance): BrowserPolicyDecision {
  return { status: 'allowed', allowance };
}

function blocked(violationKind: BrowserPolicyViolationKind): BrowserPolicyDecision {
  return {
    status: 'blocked',
    code: BROWSER_POLICY_CODE,
    violationKind,
    replacement: CANONICAL_BROWSER_REPLACEMENT,
  };
}

export function singleQuotedHeredocPart(command: string, start: number): HeredocWordPart | null {
  const end = command.indexOf("'", start + 1);
  return end < 0 ? null : { value: command.slice(start + 1, end), end: end + 1 };
}

export function doubleQuotedHeredocPart(command: string, start: number): HeredocWordPart | null {
  let value = '';
  for (let cursor = start + 1; cursor < command.length; cursor++) {
    const character = command[cursor]!;
    if (character === '"') return { value, end: cursor + 1 };
    const next = command[cursor + 1];
    if (character === '\\' && next !== undefined && /[$`"\\\n]/.test(next)) {
      if (next !== '\n') value += next;
      cursor++;
      continue;
    }
    value += character;
  }
  return null;
}

export function escapedHeredocPart(command: string, start: number): HeredocWordPart | null {
  const escaped = command[start + 1];
  if (escaped === undefined) return null;
  return { value: escaped === '\n' ? '' : escaped, end: start + 2 };
}

export function heredocDelimiterWord(command: string, start: number): HeredocWordPart | null {
  let value = '';
  let cursor = start;
  while (cursor < command.length && !/\s|[<>|;&]/.test(command[cursor]!)) {
    const character = command[cursor]!;
    const part = character === "'"
      ? singleQuotedHeredocPart(command, cursor)
      : character === '"'
        ? doubleQuotedHeredocPart(command, cursor)
        : character === '\\'
          ? escapedHeredocPart(command, cursor)
          : { value: character, end: cursor + 1 };
    if (!part) return null;
    value += part.value;
    cursor = part.end;
  }
  return cursor === start ? null : { value, end: cursor };
}

export function heredocDelimiterStart(command: string, start: number): number {
  let cursor = start;
  while (command[cursor] === ' ' || command[cursor] === '\t' || (command[cursor] === '\\' && command[cursor + 1] === '\n')) {
    cursor += command[cursor] === '\\' ? 2 : 1;
  }
  return cursor;
}

export function heredocMarkerAt(command: string, index: number): HeredocMarker | null {
  if (command[index] !== '<' || command[index + 1] !== '<' || command[index + 2] === '<') return null;
  const stripTabs = command[index + 2] === '-';
  const cursor = heredocDelimiterStart(command, index + (stripTabs ? 3 : 2));
  const word = heredocDelimiterWord(command, cursor);
  return word ? { delimiter: word.value, stripTabs, end: word.end } : null;
}

export function heredocLineAt(command: string, lineStart: number): HeredocLine {
  const newline = command.indexOf('\n', lineStart);
  const lineEnd = newline < 0 ? command.length : newline;
  const contentEnd = command[lineEnd - 1] === '\r' ? lineEnd - 1 : lineEnd;
  return { value: command.slice(lineStart, contentEnd), end: newline < 0 ? command.length : newline + 1 };
}

export function heredocBodyAt(command: string, bodyStart: number, marker: HeredocDelimiter): HeredocBody | null {
  let lineStart = bodyStart;
  while (lineStart <= command.length) {
    const line = heredocLineAt(command, lineStart);
    const candidate = marker.stripTabs ? line.value.replace(/^\t+/, '') : line.value;
    if (candidate === marker.delimiter) {
      let bodyEnd = lineStart;
      if (bodyEnd > bodyStart && command[bodyEnd - 1] === '\n') bodyEnd--;
      if (bodyEnd > bodyStart && command[bodyEnd - 1] === '\r') bodyEnd--;
      const content = command.slice(bodyStart, bodyEnd);
      return {
        content: marker.stripTabs ? content.replace(/(^|\r?\n)\t+/g, '$1') : content,
        end: line.end
      };
    }
    if (line.end === command.length) return null;
    lineStart = line.end;
  }
  return null;
}

interface ShellScanState {
  quote: '"' | "'" | null;
  escaped: boolean;
}

function scanShellCharacter(character: string, state: ShellScanState): { state: ShellScanState; literal: boolean } {
  if (state.escaped) return { state: { quote: state.quote, escaped: false }, literal: true };
  if (character === '`' || (character === '\\' && state.quote !== "'")) {
    return { state: { quote: state.quote, escaped: true }, literal: true };
  }
  if (state.quote !== null) {
    return { state: { quote: character === state.quote ? null : state.quote, escaped: false }, literal: true };
  }
  if (character === '"' || character === "'") {
    return { state: { quote: character, escaped: false }, literal: true };
  }
  return { state, literal: false };
}

function shellSeparatorLength(character: string, nextCharacter: string | undefined, prevCharacter: string | undefined): number {
  if (character === '\n') return 1;
  if (character === '&') {
    if (nextCharacter === '&') return 2;
    if (prevCharacter === '&' || prevCharacter === '|' || prevCharacter === '<' || prevCharacter === '>') return 0;
    if (nextCharacter === '|' || nextCharacter === '>') return 0;
    return 1;
  }
  if (character === ';' || character === '|') {
    return nextCharacter === character ? 2 : 1;
  }
  return 0;
}

export interface ShellSegmentSpan {
  text: string;
  separator: string | null;
}

export function splitShellSegmentsWithSpans(command: string): ShellSegmentSpan[] {
  const segments: ShellSegmentSpan[] = [];
  const pushSegment = (text: string, separator: string | null): void => {
    if (text.length > 0) {
      segments.push({ text, separator });
    }
  };
  let start = 0;
  let state: ShellScanState = { quote: null, escaped: false };
  let substitutionDepth = 0;
  let pendingDelimiters: HeredocDelimiter[] = [];
  let atWordStart = true;

  for (let index = 0; index < command.length; index++) {
    const character = command[index]!;
    const wasEscaped = state.escaped;
    const scanned = scanShellCharacter(character, state);
    state = scanned.state;
    if (scanned.literal) {
      if (character === '\\' && !wasEscaped) {
        // preserve atWordStart through escape introducer
      } else if (character === '`' && !wasEscaped) {
        atWordStart = false;
      } else if (wasEscaped && character === '\n') {
        // line continuation preserves word-start
      } else {
        atWordStart = false;
      }
      continue;
    }
    if (character === '$' && command[index + 1] === '(') {
      substitutionDepth++;
      index++;
      atWordStart = false;
      continue;
    }
    if (substitutionDepth > 0) {
      if (character === '(') substitutionDepth++;
      if (character === ')') substitutionDepth--;
      atWordStart = false;
      continue;
    }
    if ((character === '<' || character === '>') && command[index + 1] === '(') {
      substitutionDepth++;
      index++;
      atWordStart = false;
      continue;
    }
    if (character === '#' && atWordStart) {
      const newlineIndex = command.indexOf('\n', index + 1);
      if (newlineIndex < 0) {
        break;
      }
      atWordStart = false;
      index = newlineIndex - 1;
      continue;
    }
    if (character === '<' && command[index + 1] === '<') {
      const marker = heredocMarkerAt(command, index);
      if (marker !== null) {
        pendingDelimiters.push({ delimiter: marker.delimiter, stripTabs: marker.stripTabs });
        index = marker.end - 1;
        atWordStart = false;
        continue;
      }
    }
    const separatorLength = shellSeparatorLength(character, command[index + 1], index > 0 ? command[index - 1] : undefined);
    if (separatorLength === 0) {
      atWordStart = /[\s;&|()<>]/.test(character);
      continue;
    }

    if (character === '\n' && pendingDelimiters.length > 0) {
      let bodyStart = index + 1;
      let lastEnd: number | null = null;
      let unterminated = false;
      for (const delimiter of pendingDelimiters) {
        const body = heredocBodyAt(command, bodyStart, delimiter);
        if (body === null) {
          unterminated = true;
          break;
        }
        bodyStart = body.end;
        lastEnd = body.end;
      }
      pendingDelimiters = [];
      if (unterminated || lastEnd === null) {
        pushSegment(command.slice(start), null);
        start = command.length;
        break;
      }
      if (lastEnd < command.length || command[lastEnd - 1] === '\n') {
        pushSegment(command.slice(start, lastEnd - 1), '\n');
        index = lastEnd - 1;
        start = lastEnd;
        atWordStart = true;
        continue;
      }
      pushSegment(command.slice(start, lastEnd), null);
      start = lastEnd;
      index = lastEnd - 1;
      atWordStart = false;
      continue;
    }

    pushSegment(command.slice(start, index), command.slice(index, index + separatorLength));
    index += separatorLength - 1;
    start = index + 1;
    atWordStart = true;
  }

  if (start < command.length) {
    pushSegment(command.slice(start), null);
  }
  return segments;
}

export function splitShellSegments(command: string): string[] {
  return splitShellSegmentsWithSpans(command).map((span) => span.text);
}

function hasBlockedChromeLaunch(segment: string): boolean {
  const executableMatch = segment.match(CHROME_LAUNCH_PATTERN);
  return executableMatch !== null &&
    REMOTE_DEBUGGING_PATTERN.test(segment) &&
    !BROWSER_CORE_PATH_PATTERN.test(executableMatch[1]);
}

function warned(violationKind: BrowserPolicyViolationKind): BrowserPolicyDecision {
  return {
    status: 'warned',
    code: BROWSER_POLICY_CODE,
    violationKind,
    replacement: CANONICAL_BROWSER_REPLACEMENT,
  };
}

function hasUaSpoofFetch(segment: string): boolean {
  if (!FETCH_EXECUTABLE_PATTERN.test(segment)) {
    return false;
  }
  return USER_AGENT_VALUE_PATTERNS.some(pattern =>
    [...segment.matchAll(pattern)].some(match =>
      BROWSER_UA_SIGNATURE_PATTERN.test(match.slice(1).find(Boolean) || '')
    )
  );
}

function stripSurroundingQuotes(value: string): string {
  if (value.length >= 2) {
    const first = value[0]!;
    if ((first === '"' || first === "'") && value[value.length - 1] === first) {
      return value.slice(1, -1);
    }
  }
  return value;
}

function parseShellToken(text: string): { token: string; rest: string } | null {
  if (text.length === 0) return null;
  let quote: '"' | "'" | null = null;
  let escaped = false;
  let index = 0;
  while (index < text.length) {
    const character = text[index]!;
    if (escaped) {
      escaped = false;
      index++;
      continue;
    }
    if (character === '\\' && quote !== "'") {
      escaped = true;
      index++;
      continue;
    }
    if (quote !== null) {
      if (character === quote) {
        quote = null;
      }
      index++;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      index++;
      continue;
    }
    if (character === '`') {
      let end = index + 1;
      let backtickEscaped = false;
      while (end < text.length) {
        const inner = text[end]!;
        if (backtickEscaped) {
          backtickEscaped = false;
          end++;
          continue;
        }
        if (inner === '\\') {
          backtickEscaped = true;
          end++;
          continue;
        }
        if (inner === '`') {
          end++;
          break;
        }
        end++;
      }
      index = end;
      continue;
    }
    if (character === '$' && text[index + 1] === '(') {
      let depth = 1;
      index += 2;
      let innerQuote: '"' | "'" | null = null;
      let innerEscaped = false;
      while (index < text.length && depth > 0) {
        const inner = text[index]!;
        if (innerEscaped) {
          innerEscaped = false;
          index++;
          continue;
        }
        if (inner === '\\' && innerQuote !== "'") {
          innerEscaped = true;
          index++;
          continue;
        }
        if (innerQuote !== null) {
          if (inner === innerQuote) innerQuote = null;
          index++;
          continue;
        }
        if (inner === '"' || inner === "'") {
          innerQuote = inner;
          index++;
          continue;
        }
        if (inner === '(') depth++;
        else if (inner === ')') depth--;
        index++;
      }
      continue;
    }
    if (character === '$' && text[index + 1] === '{') {
      let depth = 1;
      index += 2;
      let innerQuote: '"' | "'" | null = null;
      let innerEscaped = false;
      while (index < text.length && depth > 0) {
        const inner = text[index]!;
        if (innerEscaped) {
          innerEscaped = false;
          index++;
          continue;
        }
        if (inner === '\\' && innerQuote !== "'") {
          innerEscaped = true;
          index++;
          continue;
        }
        if (innerQuote !== null) {
          if (inner === innerQuote) innerQuote = null;
          index++;
          continue;
        }
        if (inner === '"' || inner === "'") {
          innerQuote = inner;
          index++;
          continue;
        }
        if (inner === '{') depth++;
        else if (inner === '}') depth--;
        index++;
      }
      continue;
    }
    if (/\s/.test(character)) {
      break;
    }
    index++;
  }
  if (index === 0) return null;
  return { token: text.slice(0, index), rest: text.slice(index) };
}

function stripEnvPrefixes(segment: string): string {
  let rest = segment.trimStart();
  if (rest.startsWith('&')) {
    rest = rest.slice(1).trimStart();
  }
  while (true) {
    const envMatch = rest.match(/^[A-Za-z_][A-Za-z0-9_]*=\S+/);
    if (envMatch === null) break;
    const after = rest.slice(envMatch[0].length);
    if (after.length > 0 && !/^\s/.test(after)) break;
    rest = after.trimStart();
    if (rest.length === 0) return '';
  }
  return rest;
}

function extractCommandWord(segment: string): string | null {
  const rest = stripEnvPrefixes(segment);
  if (rest.length === 0) return null;
  const parsed = parseShellToken(rest);
  if (parsed === null) return null;
  const raw = stripSurroundingQuotes(parsed.token);
  const normalized = raw.replace(/\\/g, '/');
  const basename = normalized.slice(normalized.lastIndexOf('/') + 1);
  const lower = basename.toLowerCase();
  const withoutExe = lower.endsWith('.exe') ? lower.slice(0, -4) : lower;
  return withoutExe.length > 0 ? withoutExe : null;
}

function extractNodeScriptCandidate(segment: string): string | null {
  const rest = stripEnvPrefixes(segment);
  if (rest.length === 0) return null;
  const commandToken = parseShellToken(rest);
  if (commandToken === null) return null;
  let args = commandToken.rest.trimStart();
  while (args.length > 0) {
    const parsed = parseShellToken(args);
    if (parsed === null) return null;
    const stripped = stripSurroundingQuotes(parsed.token);
    if (stripped.length === 0 || !stripped.startsWith('-')) {
      return parsed.token;
    }
    args = parsed.rest.trimStart();
  }
  return null;
}

function isAbsoluteScriptPath(value: string): boolean {
  if (value.startsWith('/') || value.startsWith('\\')) return true;
  return /^[A-Za-z]:[\\/]/.test(value);
}

function normalizeForComparison(value: string): string {
  let normalized = value.replace(/\\/g, '/');
  normalized = path.posix.normalize(normalized);
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

function classifyNodeScriptToken(rawToken: string, checkoutRoot: string): BrowserPolicyDecision | null {
  const stripped = stripSurroundingQuotes(rawToken);
  let mapped = stripped;
  if (mapped.startsWith(GIT_TOPLEVEL_PREFIX)) {
    mapped = checkoutRoot + mapped.slice(GIT_TOPLEVEL_PREFIX.length);
  } else if (mapped.startsWith('~')) {
    mapped = os.homedir() + mapped.slice(1);
  } else if (!isAbsoluteScriptPath(mapped)) {
    mapped = path.join(checkoutRoot, mapped);
  }
  const unresolvable = mapped.includes('$') || mapped.includes('`');
  if (!unresolvable) {
    const expected = path.join(checkoutRoot, '.claude', 'browser-core', 'scripts', 'browser-core.mjs');
    if (normalizeForComparison(mapped) === normalizeForComparison(expected)) {
      return allowed('browser-core-adapter');
    }
  }
  if (BROWSER_CORE_TOKEN_PATTERN.test(stripped)) {
    return blocked('raw-browser-core');
  }
  return null;
}

function classifySegment(segment: string, checkoutRoot: string): BrowserPolicyDecision {
  if (extractCommandWord(segment) === 'node') {
    const candidate = extractNodeScriptCandidate(segment);
    if (candidate !== null) {
      const nodeDecision = classifyNodeScriptToken(candidate, checkoutRoot);
      if (nodeDecision !== null) {
        return nodeDecision;
      }
    }
  }
  for (const [allowance, pattern] of APPROVED_COMMANDS) {
    if (pattern.test(segment)) {
      return allowed(allowance);
    }
  }
  if (hasUaSpoofFetch(segment)) {
    return blocked('ua-spoof-fetch');
  }
  if (BROWSER_MCP_ADD_PATTERN.test(segment)) {
    return blocked('browser-mcp-registration');
  }
  if (hasBlockedChromeLaunch(segment)) {
    return blocked('chrome-debug-launch');
  }
  const engineSegment = segment.trimStart().replace(/^&\s*/, '');
  if (PLAYWRIGHT_CLI_PATTERN.test(engineSegment) || PUPPETEER_CLI_PATTERN.test(engineSegment) || INLINE_BROWSER_ENGINE_PATTERN.test(segment)) {
    return blocked('browser-engine');
  }
  return UNRELATED_DECISION;
}

export function classifyBrowserCommand(command: string, checkoutRoot: string): BrowserPolicyDecision {
  const segments = splitShellSegments(command);
  let firstAllowed: BrowserPolicyAllowance | null = null;
  for (const segment of segments) {
    const decision = classifySegment(segment, checkoutRoot);
    if (decision.status === 'blocked') {
      return decision;
    }
    if (decision.status === 'allowed' && firstAllowed === null) {
      firstAllowed = decision.allowance;
    }
  }
  if (firstAllowed !== null) {
    return allowed(firstAllowed);
  }
  return UNRELATED_DECISION;
}

export function classifyBrowserSkillName(skillName: string): BrowserPolicyDecision {
  const normalized = skillName.trim().toLowerCase();
  if (!BROWSER_TOKEN_PATTERN.test(normalized)) {
    return UNRELATED_DECISION;
  }
  if (BROWSER_CORE_SKILLS.has(normalized)) {
    return allowed('browser-core-skill');
  }
  if (USER_BROWSER_SKILLS.has(normalized)) {
    return allowed('user-browser-tool');
  }
  return blocked('browser-skill');
}

export function classifyBrowserToolName(toolName: string): BrowserPolicyDecision {
  return PERSONAL_BROWSER_MCP_TOOL_PATTERN.test(toolName)
    ? warned('personal-browser-mcp')
    : UNRELATED_DECISION;
}

export function classifyBrowserMcpRecord(record: BrowserMcpRecord): BrowserPolicyDecision {
  const name = record.name.toLowerCase();
  const description = record.description.toLowerCase();
  const executionShape = [record.command, ...record.args, record.url].join(' ').toLowerCase();
  const browserShapedName = BROWSER_TOKEN_PATTERN.test(name);
  const browserShapedDescription = /(?:browser|chrome|playwright|puppeteer|cdp) automation/.test(description);
  const browserShapedExecution = /(?:playwright|puppeteer|browser-automation|browser-mcp|chrome-devtools-mcp|chrome-remote-interface)/.test(executionShape);

  return browserShapedName || browserShapedDescription || browserShapedExecution
    ? blocked('browser-mcp-registration')
    : UNRELATED_DECISION;
}

export function classifyStaticBrowserText(line: string): StaticBrowserPolicyViolation[] {
  const violations: StaticBrowserPolicyViolation[] = [];
  if (STATIC_RAW_BROWSER_CORE_PATTERN.test(line)) {
    violations.push({
      violationKind: 'raw-browser-core',
      expectedReplacement: 'Use connectors/browser-automation or browser_packs: instead of direct browser-core invocation.',
    });
  }
  if (STATIC_PUPPETEER_PATTERN.test(line) || STATIC_PLAYWRIGHT_PATTERN.test(line)) {
    violations.push({
      violationKind: 'browser-engine',
      expectedReplacement: 'Move browser-engine code into .claude/browser-core/ or route browser work through connectors/browser-automation.',
    });
  }
  if (RELAY_PATH_PATTERN.test(line)) {
    violations.push({
      violationKind: 'relay-browser-path',
      expectedReplacement: 'Use connectors/browser-automation instead of the relay-era .claude/services/browser-automation path.',
    });
  }
  return violations;
}
