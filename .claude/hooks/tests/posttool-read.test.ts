import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test as runTest, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { parseLogFacts } from '../infrastructure/log-facts';

const SOURCE_ROOT = path.resolve(__dirname, '..', '..', '..');
const project = createTempProjectRoot('posttool-read-');
const TEMP_ROOT = project.root;

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    try {
      resetFixture();
      fn();
    } finally {
      resetHookState();
    }
  }, { timeout: 120000 });
}

function resetFixture(): void {
  resetHookState();
  fs.rmSync(path.join(TEMP_ROOT, '.spec'), { recursive: true, force: true });
}

test('batch-log fixtures carry the contract shape', () => {
  const cases = [
    { name: 'complete', status: 'success', result: 'DONE', coverage: 'Coverage: complete' },
    { name: 'partial', status: 'partial', result: 'PARTIAL', coveragePrefix: 'Coverage: residue:' },
    { name: 'failed', status: 'failed', result: 'FAILED', coverage: 'Coverage: complete' }
  ] as const;
  for (const fixture of cases) {
    const fixturePath = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'batch-logs', `${fixture.name}.md`);
    expect(fs.existsSync(fixturePath), `${fixture.name} fixture exists`).toBe(true);
    const content = fs.readFileSync(fixturePath, 'utf8');
    const frontmatter = extractFrontmatter(content);
    expect(frontmatter !== null && !isFrontmatterError(frontmatter), `${fixture.name} frontmatter parses`).toBe(true);
    for (const key of ['skill', 'task', 'started', 'completed', 'status', 'result', 'written', 'failed', 'warnings']) {
      expect(Object.prototype.hasOwnProperty.call(frontmatter, key), `${fixture.name} has ${key}`).toBe(true);
    }
    expect((frontmatter as Record<string, unknown>).status, `${fixture.name} status`).toBe(fixture.status);
    expect((frontmatter as Record<string, unknown>).result, `${fixture.name} result`).toBe(fixture.result);
    const facts = parseLogFacts(content, null);
    expect(facts.outcome, `${fixture.name} facts outcome`).toBe(fixture.result);
    expect(facts.coverage.kind, `${fixture.name} facts coverage`).toBe('coverage' in fixture ? 'complete' : 'residue');
    if (facts.coverage.kind === 'residue') {
      expect(facts.coverage.obligations.length, `${fixture.name} residue has obligations`).toBeGreaterThan(0);
    }
  }
});

test('skill log template frontmatter carries the result block', () => {
  const template = fs.readFileSync(
    path.join(SOURCE_ROOT, '.claude', 'workflow', 'templates', 'skill-log-template.md'),
    'utf8'
  );
  const frontmatter = extractFrontmatter(template);
  expect(frontmatter !== null && !isFrontmatterError(frontmatter), 'template frontmatter parses').toBe(true);
  for (const key of ['result', 'written', 'failed', 'warnings']) {
    expect(Object.prototype.hasOwnProperty.call(frontmatter, key), `template frontmatter has ${key}`).toBe(true);
  }
});

afterAll(() => {
  project.cleanup();
});
