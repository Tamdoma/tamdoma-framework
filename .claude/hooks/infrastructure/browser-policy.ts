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

const UNRELATED_DECISION: BrowserPolicyDecision = { status: 'unrelated' };
const COMMAND_TOKEN = String.raw`(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\s;&|]+)`;
const TRAILING_ARGUMENTS = String.raw`(?:\s+${COMMAND_TOKEN})*`;
const BROWSER_CORE_ENTRY = String.raw`(?:"[^"\r\n]*browser-core[\\/]scripts[\\/]browser-core\.mjs"|'[^'\r\n]*browser-core[\\/]scripts[\\/]browser-core\.mjs'|[^\s;&|]*browser-core[\\/]scripts[\\/]browser-core\.mjs)`;

const APPROVED_COMMANDS: readonly [BrowserPolicyAllowance, RegExp][] = [
  ['browser-core-script', new RegExp(String.raw`^\s*bun\s+run\s+browser-core:[a-z0-9:_-]+${TRAILING_ARGUMENTS}\s*$`, 'i')],
  ['browser-core-adapter', new RegExp(String.raw`^\s*node\s+${BROWSER_CORE_ENTRY}\s+${COMMAND_TOKEN}${TRAILING_ARGUMENTS}\s*$`, 'i')],
  ['playwright-install', /^\s*npx\s+playwright\s+install(?:\s+--with-deps)?\s*$/i],
  ['playwright-package-script', new RegExp(String.raw`^\s*npm\s+run\s+test:e2e(?:[:a-z0-9_-]*)?${TRAILING_ARGUMENTS}\s*$`, 'i')],
];

const RAW_BROWSER_CORE_PATTERN = /\bnode\s+(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\s;&|]+)*browser-core(?:[\\/].*scripts[\\/].*browser-core\.mjs|\.mjs)/i;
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
const BROWSER_SKILL_PATTERN = /(?:^|[-:])(browser|chrome|playwright|puppeteer|cdp)(?:$|[-:])/i;
const BROWSER_MCP_NAME_PATTERN = /(?:^|[-:])(browser|chrome|playwright|puppeteer|cdp)(?:$|[-:])/i;
const USER_BROWSER_SKILLS = new Set(['chrome-cdp', 'claude-in-chrome']);
const PERSONAL_BROWSER_MCP_TOOL_PATTERN = /^mcp__claude-in-chrome__.+$/;
const BROWSER_CORE_SKILLS = new Set(['browser-core']);

const STATIC_RAW_BROWSER_CORE_PATTERN = /node\s+.*browser-core(?:[\\/].*scripts[\\/].*browser-core\.mjs|\.mjs)/i;
const STATIC_PUPPETEER_PATTERN = /require\(['"]puppeteer/i;
const STATIC_PLAYWRIGHT_PATTERN = /import\s+.*playwright/i;
const RELAY_PATH_PATTERN = /\.claude[\\/]services[\\/]browser-automation/i;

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

function shellSeparatorLength(character: string, nextCharacter: string | undefined): number {
  if (character === '&') return nextCharacter === '&' ? 2 : 0;
  if (character === ';' || character === '|') return nextCharacter === character ? 2 : 1;
  return 0;
}

export function splitShellSegments(command: string): string[] {
  const segments: string[] = [];
  let start = 0;
  let state: ShellScanState = { quote: null, escaped: false };
  let substitutionDepth = 0;

  for (let index = 0; index < command.length; index++) {
    const character = command[index]!;
    const scanned = scanShellCharacter(character, state);
    state = scanned.state;
    if (scanned.literal) continue;
    if (character === '$' && command[index + 1] === '(') {
      substitutionDepth++;
      index++;
      continue;
    }
    if (substitutionDepth > 0) {
      if (character === '(') substitutionDepth++;
      if (character === ')') substitutionDepth--;
      continue;
    }
    const separatorLength = shellSeparatorLength(character, command[index + 1]);
    if (separatorLength === 0) continue;

    segments.push(command.slice(start, index));
    index += separatorLength - 1;
    start = index + 1;
  }

  segments.push(command.slice(start));
  return segments;
}

function hasBlockedChromeLaunch(command: string): boolean {
  return splitShellSegments(command).some(segment => {
    const executableMatch = segment.match(CHROME_LAUNCH_PATTERN);
    return executableMatch !== null &&
      REMOTE_DEBUGGING_PATTERN.test(segment) &&
      !BROWSER_CORE_PATH_PATTERN.test(executableMatch[1]);
  });
}

function warned(violationKind: BrowserPolicyViolationKind): BrowserPolicyDecision {
  return {
    status: 'warned',
    code: BROWSER_POLICY_CODE,
    violationKind,
    replacement: CANONICAL_BROWSER_REPLACEMENT,
  };
}

function hasUaSpoofFetch(command: string): boolean {
  return splitShellSegments(command).some(segment => {
    if (!FETCH_EXECUTABLE_PATTERN.test(segment)) {
      return false;
    }
    return USER_AGENT_VALUE_PATTERNS.some(pattern =>
      [...segment.matchAll(pattern)].some(match =>
        BROWSER_UA_SIGNATURE_PATTERN.test(match.slice(1).find(Boolean) || '')
      )
    );
  });
}

export function classifyBrowserCommand(command: string): BrowserPolicyDecision {
  for (const [allowance, pattern] of APPROVED_COMMANDS) {
    if (pattern.test(command)) {
      return allowed(allowance);
    }
  }

  if (hasUaSpoofFetch(command)) {
    return blocked('ua-spoof-fetch');
  }

  if (BROWSER_MCP_ADD_PATTERN.test(command)) {
    return blocked('browser-mcp-registration');
  }
  if (hasBlockedChromeLaunch(command)) {
    return blocked('chrome-debug-launch');
  }
  if (PLAYWRIGHT_CLI_PATTERN.test(command) || PUPPETEER_CLI_PATTERN.test(command) || INLINE_BROWSER_ENGINE_PATTERN.test(command)) {
    return blocked('browser-engine');
  }
  if (RAW_BROWSER_CORE_PATTERN.test(command)) {
    return blocked('raw-browser-core');
  }

  return UNRELATED_DECISION;
}

export function classifyBrowserSkillName(skillName: string): BrowserPolicyDecision {
  const normalized = skillName.trim().toLowerCase();
  if (!BROWSER_SKILL_PATTERN.test(normalized)) {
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
  const browserShapedName = BROWSER_MCP_NAME_PATTERN.test(name);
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
