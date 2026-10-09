import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';

const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const SCRIPT = path.join(REPO_ROOT, '.claude', 'skills', 'write-research-voc', 'scripts', 'check-voc-research.ts');
const TEMP = fs.mkdtempSync(path.join(os.tmpdir(), 'voc-research-check-'));

afterAll(() => {
  fs.rmSync(TEMP, { recursive: true, force: true });
});

interface CheckRun {
  exitCode: number;
  stdout: string;
  stderr: string;
}

const SCOPE = [
  'scope:',
  '  offer: Boat detailing',
  '  audience: Marina boat owners',
  '  market: Tampa, FL',
  '  sources: [client reviews, forums]',
  'built: 2026-10-09',
  'route: default'
];

const SOURCES_TRIED = [
  'sources_tried:',
  '  - { source: client reviews, url: "https://example.com/reviews", result: found, reason: "12 reviews read" }'
];

const ENTRY: Record<string, string> = {
  quote: '"The boat smelled like new for weeks."',
  source_url: 'https://example.com/reviews/1',
  context: 'Owner of a 30ft cruiser, review of a full detail',
  retrieved: '2026-10-09',
  source_tag: 'client',
  bucket: 'desired_outcomes'
};

function entryLines(entry: Record<string, string>): string[] {
  return Object.entries(entry).map(([key, value], index) => (index === 0 ? '  - ' : '    ') + key + ': ' + value);
}

function writeFile(name: string, frontmatter: string[]): string {
  const file = path.join(TEMP, name + '.md');
  fs.writeFileSync(file, ['---', ...frontmatter, '---', '', '# Customer words', ''].join('\n'));
  return file;
}

function check(file: string): CheckRun {
  const result = Bun.spawnSync(['bun', SCRIPT, file], { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' });
  return { exitCode: result.exitCode, stdout: result.stdout.toString().trim(), stderr: result.stderr.toString() };
}

function withEntry(name: string, entry: Record<string, string>): string {
  return writeFile(name, [...SCOPE, ...SOURCES_TRIED, 'entries:', ...entryLines(entry)]);
}

test('usable file prints usable and exits 0', () => {
  const run = check(withEntry('usable', ENTRY));
  expect(run).toEqual({ exitCode: 0, stdout: 'usable', stderr: '' });
});

test('empty entries with reasoned sources prints empty and exits 0', () => {
  const run = check(writeFile('empty-with-reasons', [...SCOPE, ...SOURCES_TRIED, 'entries: []']));
  expect(run).toEqual({ exitCode: 0, stdout: 'empty', stderr: '' });
});

test('empty entries without sources_tried fails', () => {
  const run = check(writeFile('empty-without-sources', [...SCOPE, 'sources_tried: []', 'entries: []']));
  expect(run.exitCode).toBe(1);
  expect(run.stderr).toContain('NO_SOURCES_TRIED');
});

test('unknown source_tag fails', () => {
  const run = check(withEntry('bad-tag', { ...ENTRY, source_tag: 'owner' }));
  expect(run.exitCode).toBe(1);
  expect(run.stderr).toContain('UNKNOWN_SOURCE_TAG');
});

test('unknown bucket fails', () => {
  const run = check(withEntry('bad-bucket', { ...ENTRY, bucket: 'delights' }));
  expect(run.exitCode).toBe(1);
  expect(run.stderr).toContain('UNKNOWN_BUCKET');
});

test('entry missing a field fails', () => {
  const { context: _dropped, ...partial } = ENTRY;
  const run = check(withEntry('missing-field', partial));
  expect(run.exitCode).toBe(1);
  expect(run.stderr).toContain('ENTRY_FIELD_MISSING');
});

test('non-https source_url fails', () => {
  const run = check(withEntry('http-url', { ...ENTRY, source_url: 'http://example.com/reviews/1' }));
  expect(run.exitCode).toBe(1);
  expect(run.stderr).toContain('SOURCE_URL_NOT_HTTPS');
});
