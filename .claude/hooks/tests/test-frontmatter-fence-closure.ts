#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { assert, assertDeepEqual, assertEqual } from './harness/asserts';
import { finish, test } from './harness/test-harness';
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
import { resetTestSpecRoot, setTestSpecRoot } from '../infrastructure/paths';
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
    assertDeepEqual(
      splitFrontmatter(content),
      { frontmatter: 'name: example', body: '\n\nBody\n' },
      `${name} split result`
    );
    assertEqual(
      rewriteFrontmatter(content, (frontmatter) => frontmatter.replace('example', 'updated')),
      '---\nname: updated\n---\n\nBody\n',
      `${name} rewrite result`
    );
    assertEqual(removeFrontmatter(content), '\nBody\n', `${name} remove result`);
    assertEqual(extractFrontmatter(content)?.name, 'example', `${name} typed extraction`);
  }
});

test('frontmatter utilities preserve null and parse-error contracts', () => {
  for (const { name, newline, bom } of FRONTMATTER_BYTE_SHAPES) {
    const noFence = `${bom}Body${newline}`;
    assertEqual(splitFrontmatter(noFence), null, `${name} no-fence split`);
    assertEqual(rewriteFrontmatter(noFence, (value) => value), null, `${name} no-fence rewrite`);
    assertEqual(removeFrontmatter(noFence), 'Body\n', `${name} no-fence removal normalization`);
    assertEqual(extractFrontmatter(noFence), null, `${name} no-fence extraction`);

    const fenceOnly = `${bom}---${newline}name: example${newline}---`;
    assertDeepEqual(splitFrontmatter(fenceOnly), { frontmatter: 'name: example', body: '' }, `${name} fence-only split`);
    assertEqual(rewriteFrontmatter(fenceOnly, (value) => value), '---\nname: example\n---', `${name} fence-only rewrite`);
    assertEqual(removeFrontmatter(fenceOnly), '', `${name} fence-only removal`);
    assertEqual(extractFrontmatter(fenceOnly)?.name, 'example', `${name} fence-only extraction`);

    const malformed = `${bom}---${newline}name: [${newline}---`;
    assertDeepEqual(splitFrontmatter(malformed), { frontmatter: 'name: [', body: '' }, `${name} malformed split`);
    assertEqual(rewriteFrontmatter(malformed, (value) => value), '---\nname: [\n---', `${name} malformed rewrite`);
    assertEqual(removeFrontmatter(malformed), '', `${name} malformed removal`);
    assert(isFrontmatterError(extractFrontmatter(malformed)), `${name} malformed YAML must return _error`);

    const empty = `${bom}---${newline}${newline}---`;
    assertDeepEqual(splitFrontmatter(empty), { frontmatter: '', body: '' }, `${name} empty split`);
    assertEqual(rewriteFrontmatter(empty, (value) => value), '---\n\n---', `${name} empty rewrite`);
    assertEqual(removeFrontmatter(empty), '', `${name} empty removal`);
    assert(isFrontmatterError(extractFrontmatter(empty)), `${name} empty YAML must return _error`);
  }
});

test('frontmatter warning helper has a stable code and delivery format', () => {
  assertDeepEqual(
    frontmatterParseWarning('config.md', 'bad YAML'),
    {
      code: 'frontmatter-parse-failed',
      message: 'Could not parse frontmatter; using fallback',
      meta: { path: 'config.md', reason: 'bad YAML' }
    },
    'warning entry'
  );
  assertEqual(
    formatFrontmatterParseWarning('config.md', 'bad YAML'),
    '[tamdoma][WARN][frontmatter-parse-failed] Could not parse frontmatter; using fallback path=config.md reason=bad YAML',
    'warning string'
  );
});

test('lexical skill readers preserve field extraction across newline variants', () => {
  const content = '---\r\nname: dev-build-example\r\nmcp_tools: [browser, search]\r\n---\r\n';
  assertDeepEqual(parseSkillMcpTools(content), ['browser', 'search'], 'tool extraction');
  assertEqual(extractSkillName(content), 'dev-build-example', 'name extraction');
  assert(validateToolBudget('x/SKILL.md', 'body').warnings[0].includes('frontmatter-parse-failed'), 'tool warning');
  assert(validateSkillNaming('x/SKILL.md', 'body').warning?.includes('frontmatter-parse-failed') === true, 'name warning');
});

test('CRLF config profile resolves and malformed existing config warns once per resolution', () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'frontmatter-profile-'));
  const configPath = path.join(tempRoot, 'config.md');
  const originalLog = console.log;
  const originalNow = Date.now;
  const logs: string[] = [];
  let now = 10000;
  try {
    Date.now = () => now;
    setTestSpecRoot(tempRoot);
    fs.writeFileSync(configPath, '---\r\nvalidation_profile: fast\r\n---\r\n', 'utf8');
    invalidateCache();
    assertEqual(getProfile(true).name, 'fast', 'CRLF profile');

    fs.writeFileSync(configPath, 'not frontmatter', 'utf8');
    invalidateCache();
    console.log = (...values: unknown[]) => logs.push(values.map(String).join(' '));
    assertEqual(getProfile(true).name, 'balanced', 'malformed fallback');
    now += 4999;
    assertEqual(getProfile().name, 'balanced', 'cached fallback');
    assertEqual(logs.filter((line) => line.includes('frontmatter-parse-failed')).length, 1, 'warning count');
    now += 1;
    assertEqual(getProfile().name, 'balanced', 'expired fallback');
    assertEqual(logs.filter((line) => line.includes('frontmatter-parse-failed')).length, 2, 'expired warning count');
  } finally {
    console.log = originalLog;
    Date.now = originalNow;
    resetTestSpecRoot();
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
  assert(violations.length === 0, `local frontmatter fence patterns: ${violations.join(', ')}`);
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
  assert(positives.every(hasFrontmatterFencePattern), 'all legacy fixture shapes must be rejected');
  assert(negatives.every((source) => !hasFrontmatterFencePattern(source)), 'unrelated delimiter shapes must pass');
});

test('posttool progression derives state context from the effective snapshot', () => {
  const source = fs.readFileSync(path.join(process.cwd(), '.claude', 'hooks', 'posttool', 'posttool-agent.ts'), 'utf8');
  assert(!source.includes('parseStateContext'), 'redundant state parser must be removed');
  assert(!source.includes('stateContextFromSnapshot'), 'single-use snapshot mapping helper must stay inlined');
  assert(source.includes('normalizeProgressionMode(phaseRead.snapshot.mode)'), 'snapshot mode must be reused');
});

finish();
