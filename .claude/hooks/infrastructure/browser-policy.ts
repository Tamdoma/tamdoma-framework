export const BROWSER_POLICY_CODE = 'browser-path-policy';
export const CANONICAL_BROWSER_REPLACEMENT = '`blepsis <op>` — Install blepsis: `git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install` (Node 22+, Chrome-family browser).';

export type BrowserPolicyAllowance =
  | 'blepsis-skill';

export type BrowserPolicyViolationKind =
  | 'raw-browser-core'
  | 'browser-engine'
  | 'browser-mcp-registration'
  | 'browser-skill'
  | 'relay-browser-path';

export type BrowserPolicyDecision =
  | { status: 'unrelated' }
  | { status: 'allowed'; allowance: BrowserPolicyAllowance }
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

const BROWSER_TOKEN_PATTERN = /(?:^|[-:])(browser|chrome|playwright|puppeteer|cdp)(?:$|[-:])/i;
const IGNORED_BROWSER_SKILLS = new Set(['claude-in-chrome']);
const BLEPSIS_SKILLS = new Set(['blepsis']);

const STATIC_RAW_BROWSER_CORE_PATTERN = /(?:node|bun)\s+.*(?:browser-core(?:[\\/].*scripts[\\/].*browser-core\.mjs|\.mjs)|blepsis\.mjs)/i;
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

export function classifyBrowserSkillName(skillName: string): BrowserPolicyDecision {
  const normalized = skillName.trim().toLowerCase();
  if (BLEPSIS_SKILLS.has(normalized)) {
    return allowed('blepsis-skill');
  }
  if (!BROWSER_TOKEN_PATTERN.test(normalized)) {
    return UNRELATED_DECISION;
  }
  if (IGNORED_BROWSER_SKILLS.has(normalized)) {
    return UNRELATED_DECISION;
  }
  return blocked('browser-skill');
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
      expectedReplacement: 'Run `blepsis <op>` via connectors/browser-automation instead of invoking a browser-core or blepsis.mjs script path.',
    });
  }
  if (STATIC_PUPPETEER_PATTERN.test(line) || STATIC_PLAYWRIGHT_PATTERN.test(line)) {
    violations.push({
      violationKind: 'browser-engine',
      expectedReplacement: 'Route browser-engine work through `blepsis <op>` via connectors/browser-automation.',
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
