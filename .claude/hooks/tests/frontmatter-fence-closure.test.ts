
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';
import {
  extractFrontmatter,
  isFrontmatterError,
  removeFrontmatter,
  rewriteFrontmatter,
  splitFrontmatter
} from '../infrastructure/frontmatter-utils';
import {
  formatFrontmatterParseWarning,
  frontmatterParseWarning
} from '../infrastructure/hook-logger';
import { parseSkillMcpTools, validateToolBudget } from '../validation/validate-tool-budget';
import { extractSkillName, validateSkillNaming } from '../validation/skill-naming';
import { setTestSpecRoot } from '../infrastructure/paths';
import { getProfile, invalidateCache } from '../infrastructure/validation-profile';

const FRONTMATTER_BYTE_SHAPES: ReadonlyArray<{
  name: string;
  newline: string;
  bom: string;
}> = [
  { name: 'LF', newline: '\n', bom: '' },
  { name: 'CRLF', newline: '\r\n', bom: '' },
  { name: 'CRCRLF', newline: '\r\r\n', bom: '' },
  { name: 'CR', newline: '\r', bom: '' },
  { name: 'BOM', newline: '\n', bom: '\uFEFF' }
];

function productionTypeScriptFiles(root: string): string[] {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      return entry.name === 'tests' ? [] : productionTypeScriptFiles(fullPath);
    }
    return entry.isFile() && entry.name.endsWith('.ts') ? [fullPath] : [];
  });
}

function hasFrontmatterFencePattern(source: string): boolean {
  const regexLiterals = source.match(/\/(?:\\.|[^/\r\n])+\/[dgimsuvy]*/g) ?? [];
  const regexpConstructors = [...source.matchAll(/new\s+RegExp\s*\(\s*(['"`])([\s\S]*?)\1/g)]
    .map((match) => match[2]);
  return [...regexLiterals, ...regexpConstructors].some((candidate) => {
    const normalizedEscapes = candidate.replace(/\\\\/g, '\\').replace(/\s+/g, '');
    return normalizedEscapes.includes('^---') && normalizedEscapes.includes('[\\s\\S]*?');
  });
}

test('frontmatter utilities normalize supported byte shapes and preserve body boundaries', () => {
  for (const { name, newline, bom } of FRONTMATTER_BYTE_SHAPES) {
    const content = `${bom}---${newline}name: example${newline}---${newline}${newline}Body${newline}`;
    expect(splitFrontmatter(content), `${name} split result`).toEqual({ frontmatter: 'name: example', body: '\n\nBody\n' });
    expect(rewriteFrontmatter(content, (frontmatter) => frontmatter.replace('example', 'updated')), `${name} rewrite result`).toBe('---\nname: updated\n---\n\nBody\n');
    expect(removeFrontmatter(content), `${name} remove result`).toBe('\nBody\n');
    expect(extractFrontmatter(content)?.name, `${name} typed extraction`).toBe('example');
  }
});

test('frontmatter utilities preserve null and parse-error contracts', () => {
  for (const { name, newline, bom } of FRONTMATTER_BYTE_SHAPES) {
    const noFence = `${bom}Body${newline}`;
    expect(splitFrontmatter(noFence), `${name} no-fence split`).toBe(null);
    expect(rewriteFrontmatter(noFence, (value) => value), `${name} no-fence rewrite`).toBe(null);
    expect(removeFrontmatter(noFence), `${name} no-fence removal normalization`).toBe('Body\n');
    expect(extractFrontmatter(noFence), `${name} no-fence extraction`).toBe(null);

    const fenceOnly = `${bom}---${newline}name: example${newline}---`;
    expect(splitFrontmatter(fenceOnly), `${name} fence-only split`).toEqual({ frontmatter: 'name: example', body: '' });
    expect(rewriteFrontmatter(fenceOnly, (value) => value), `${name} fence-only rewrite`).toBe('---\nname: example\n---');
    expect(removeFrontmatter(fenceOnly), `${name} fence-only removal`).toBe('');
    expect(extractFrontmatter(fenceOnly)?.name, `${name} fence-only extraction`).toBe('example');

    const malformed = `${bom}---${newline}name: [${newline}---`;
    expect(splitFrontmatter(malformed), `${name} malformed split`).toEqual({ frontmatter: 'name: [', body: '' });
    expect(rewriteFrontmatter(malformed, (value) => value), `${name} malformed rewrite`).toBe('---\nname: [\n---');
    expect(removeFrontmatter(malformed), `${name} malformed removal`).toBe('');
    expect(isFrontmatterError(extractFrontmatter(malformed)), `${name} malformed YAML must return _error`).toBe(true);

    const empty = `${bom}---${newline}${newline}---`;
    expect(splitFrontmatter(empty), `${name} empty split`).toEqual({ frontmatter: '', body: '' });
    expect(rewriteFrontmatter(empty, (value) => value), `${name} empty rewrite`).toBe('---\n\n---');
    expect(removeFrontmatter(empty), `${name} empty removal`).toBe('');
    expect(isFrontmatterError(extractFrontmatter(empty)), `${name} empty YAML must return _error`).toBe(true);
  }
});

test('frontmatter warning helper has a stable code and delivery format', () => {
  expect(frontmatterParseWarning('config.md', 'bad YAML'), 'warning entry').toEqual({
      code: 'frontmatter-parse-failed',
      message: 'Could not parse frontmatter; using fallback',
      meta: { path: 'config.md', reason: 'bad YAML' }
    });
  for (const token of ['[frontmatter-parse-failed]', 'path=config.md', 'reason=bad YAML']) {
    expect(formatFrontmatterParseWarning('config.md', 'bad YAML').includes(token), `warning string carries ${token}`).toBe(true);
  }
});

test('lexical skill readers preserve field extraction across newline variants', () => {
  const content = '---\r\nname: dev-build-example\r\nmcp_tools: [browser, search]\r\n---\r\n';
  expect(parseSkillMcpTools(content), 'tool extraction').toEqual(['browser', 'search']);
  expect(extractSkillName(content), 'name extraction').toBe('dev-build-example');
  expect(validateToolBudget('x/SKILL.md', 'body').warnings[0].includes('frontmatter-parse-failed'), 'tool warning').toBe(true);
  expect(validateSkillNaming('x/SKILL.md', 'body').warning?.includes('frontmatter-parse-failed') === true, 'name warning').toBe(true);
});

test('CRLF config profile resolves and malformed existing config warns once per resolution', () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'frontmatter-profile-'));
  const configPath = path.join(tempRoot, 'config.md');
  const originalError = console.error;
  const originalNow = Date.now;
  const logs: string[] = [];
  let now = 10000;
  const restoreSpecRoot = setTestSpecRoot(tempRoot);
  try {
    Date.now = () => now;
    fs.writeFileSync(configPath, '---\r\nvalidation_profile: fast\r\n---\r\n', 'utf8');
    invalidateCache();
    expect(getProfile(true).name, 'CRLF profile').toBe('fast');

    fs.writeFileSync(configPath, 'not frontmatter', 'utf8');
    invalidateCache();
    console.error = (...values: unknown[]) => logs.push(values.map(String).join(' '));
    expect(getProfile(true).name, 'malformed fallback').toBe('balanced');
    now += 4999;
    expect(getProfile().name, 'cached fallback').toBe('balanced');
    expect(logs.filter((line) => line.includes('frontmatter-parse-failed')).length, 'warning count').toBe(1);
    now += 1;
    expect(getProfile().name, 'expired fallback').toBe('balanced');
    expect(logs.filter((line) => line.includes('frontmatter-parse-failed')).length, 'expired warning count').toBe(2);
  } finally {
    console.error = originalError;
    Date.now = originalNow;
    restoreSpecRoot();
    fs.rmSync(tempRoot, { recursive: true, force: true });
    invalidateCache();
  }
});

test('production frontmatter parsing has one fence-pattern owner', () => {
  const hooksRoot = path.join(process.cwd(), '.claude', 'hooks');
  const violations = productionTypeScriptFiles(hooksRoot).flatMap((filePath) => {
    const normalizedPath = filePath.replace(/\\/g, '/');
    const approvedOwner = normalizedPath.endsWith('/infrastructure/frontmatter-utils.ts');
    return hasFrontmatterFencePattern(fs.readFileSync(filePath, 'utf8')) && !approvedOwner
      ? [normalizedPath]
      : [];
  });
  expect(violations.length === 0, `local frontmatter fence patterns: ${violations.join(', ')}`).toBe(true);
});

test('closure detector catches legacy fence declarations without flagging unrelated delimiters', () => {
  const positives = [
    String.raw`content.match(/^---\n([\s\S]*?)\n---/)`,
    String.raw`const FRONTMATTER_PATTERN = /^---\n([\s\S]*?)\n---/;`,
    String.raw`const pattern = /^---\r?\n([\s\S]*?)\r?\n---/;`,
    String.raw`const pattern = new RegExp('^---\\n([\\s\\S]*?)\\n---');`
  ];
  const negatives = [
    String.raw`const HORIZONTAL_RULE_PATTERN = /^---+$/;`,
    'const output = `---\\n${frontmatter}\\n---`;'
  ];
  expect(positives.every(hasFrontmatterFencePattern), 'all legacy fixture shapes must be rejected').toBe(true);
  expect(negatives.every((source) => !hasFrontmatterFencePattern(source)), 'unrelated delimiter shapes must pass').toBe(true);
});

test('posttool progression derives state context from the effective snapshot', () => {
  const source = fs.readFileSync(path.join(process.cwd(), '.claude', 'hooks', 'posttool', 'skill-completion.ts'), 'utf8');
  expect(!source.includes('parseStateContext'), 'redundant state parser must be removed').toBe(true);
  expect(!source.includes('stateContextFromSnapshot'), 'single-use snapshot mapping helper must stay inlined').toBe(true);
  expect(source.includes('phaseSnapshot: phaseRead.snapshot'), 'snapshot must be reused for progression').toBe(true);
  expect(source.includes('phaseStateContent: phaseRead.content'), 'snapshot content must be reused for progression').toBe(true);
});

