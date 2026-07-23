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
  const variants = [
    { newline: '\n', bom: '' },
    { newline: '\r\n', bom: '' },
    { newline: '\r\r\n', bom: '' },
    { newline: '\r', bom: '' },
    { newline: '\n', bom: '\uFEFF' }
  ];
  for (const { newline, bom } of variants) {
    const content = `${bom}---${newline}name: example${newline}---${newline}${newline}Body${newline}`;
    assertDeepEqual(
      splitFrontmatter(content),
      { frontmatter: 'name: example', body: '\n\nBody\n' },
      'split result'
    );
    assertEqual(
      rewriteFrontmatter(content, (frontmatter) => frontmatter.replace('example', 'updated')),
      '---\nname: updated\n---\n\nBody\n',
      'rewrite result'
    );
    assertEqual(removeFrontmatter(content), '\nBody\n', 'remove result');
    assertEqual(extractFrontmatter(content)?.name, 'example', 'typed extraction');
  }
});

test('frontmatter utilities preserve null and parse-error contracts', () => {
  for (const newline of ['\n', '\r\n', '\r\r\n', '\r']) {
    const noFence = `Body${newline}`;
    assertEqual(splitFrontmatter(noFence), null, 'no-fence split');
    assertEqual(rewriteFrontmatter(noFence, (value) => value), null, 'no-fence rewrite');
    assertEqual(removeFrontmatter(noFence), 'Body\n', 'no-fence removal normalization');
    assertEqual(extractFrontmatter(noFence), null, 'no-fence extraction');

    const fenceOnly = `---${newline}name: example${newline}---`;
    assertDeepEqual(splitFrontmatter(fenceOnly), { frontmatter: 'name: example', body: '' }, 'fence-only split');
    assertEqual(rewriteFrontmatter(fenceOnly, (value) => value), '---\nname: example\n---', 'fence-only rewrite');
    assertEqual(removeFrontmatter(fenceOnly), '', 'fence-only removal');
    assertEqual(extractFrontmatter(fenceOnly)?.name, 'example', 'fence-only extraction');

    const malformed = `---${newline}name: [${newline}---`;
    assertDeepEqual(splitFrontmatter(malformed), { frontmatter: 'name: [', body: '' }, 'malformed split');
    assertEqual(rewriteFrontmatter(malformed, (value) => value), '---\nname: [\n---', 'malformed rewrite');
    assertEqual(removeFrontmatter(malformed), '', 'malformed removal');
    assert(isFrontmatterError(extractFrontmatter(malformed)), 'malformed YAML must return _error');

    const empty = `---${newline}${newline}---`;
    assertDeepEqual(splitFrontmatter(empty), { frontmatter: '', body: '' }, 'empty split');
    assertEqual(rewriteFrontmatter(empty, (value) => value), '---\n\n---', 'empty rewrite');
    assertEqual(removeFrontmatter(empty), '', 'empty removal');
    assert(isFrontmatterError(extractFrontmatter(empty)), 'empty YAML must return _error');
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
  assert(source.includes('stateContextFromSnapshot(phaseRead.snapshot, phaseRead.content)'), 'snapshot context must be reused');
});

finish();
