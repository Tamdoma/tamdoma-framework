import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { dump } from 'js-yaml';

const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const SCRIPT = path.join(REPO_ROOT, '.claude', 'skills', 'write-research-voc', 'scripts', 'check-local-facts.ts');
const TEMP = fs.mkdtempSync(path.join(os.tmpdir(), 'local-facts-check-'));

afterAll(() => {
  fs.rmSync(TEMP, { recursive: true, force: true });
});

interface CheckRun {
  exitCode: number;
  stdout: string;
  stderr: string;
}

type Frontmatter = Record<string, object | string>;

const ENTRY = {
  id: 'summit-01',
  place: 'Summit',
  type: 'history',
  statement: 'Summit was incorporated as a city in 1899.',
  excerpt: 'Summit was incorporated as a city on April 11, 1899.',
  context: 'City history page, founding section',
  url: 'https://example.com/summit/history',
  retrieved: '2026-10-09',
  subject: 'incorporation',
  qualifications: { place: 'Summit, NJ', time: 'current' }
};

const CONFLICT = {
  place: 'Summit',
  subject: 'train time to Manhattan',
  owner_value: '35 minutes',
  owner_source: 'locations/summit/info.md',
  outside_value: '45 minutes',
  outside_url: 'https://example.com/transit/summit',
  retrieved: '2026-10-09'
};

const VALID: Frontmatter = {
  built: '2026-10-09',
  route: 'local',
  scope: {
    places: [
      { place: 'Summit', location: 'summit', source_path: 'locations/summit/geo-areas.md', folder_text: 'home of the clinic' },
      { place: 'Chatham', location: 'summit', source_path: 'locations/summit/geo-areas.md', folder_text: 'runners and youth athletes' }
    ]
  },
  sources_tried: [
    { place: 'Summit', source: 'city site', url: 'https://example.com/summit/history', result: 'found', reason: 'history page read' },
    { place: 'Chatham', source: 'city site', url: 'https://example.com/chatham', result: 'none', reason: 'no dated facts on the page' }
  ],
  conflicts: [CONFLICT],
  entries: [ENTRY]
};

function writeText(name: string, text: string): string {
  const file = path.join(TEMP, name + '.md');
  fs.writeFileSync(file, text);
  return file;
}

function writeFile(name: string, frontmatter: Frontmatter): string {
  return writeText(name, ['---', dump(frontmatter).trimEnd(), '---', '', '# Local facts', ''].join('\n'));
}

function check(file: string): CheckRun {
  const result = Bun.spawnSync(['bun', SCRIPT, file], { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' });
  return { exitCode: result.exitCode, stdout: result.stdout.toString().trim(), stderr: result.stderr.toString() };
}

function expectFailure(file: string, code: string): void {
  const run = check(file);
  expect(run.exitCode).toBe(1);
  expect(run.stdout).toBe('');
  expect(run.stderr).toContain(`check-local-facts: ${code}: `);
}

const withEntries = (entries: object[]): Frontmatter => ({ ...VALID, entries });

test('valid file prints usable and one NO_AREA_FACTS line per place without entries', () => {
  const run = check(writeFile('valid', VALID));
  expect(run).toEqual({ exitCode: 0, stdout: 'usable\nNO_AREA_FACTS Chatham', stderr: '' });
});

test('every place with an entry prints only usable', () => {
  const run = check(writeFile('all-covered', withEntries([ENTRY, { ...ENTRY, id: 'chatham-01', place: 'Chatham' }])));
  expect(run).toEqual({ exitCode: 0, stdout: 'usable', stderr: '' });
});

test('SAB place with a null location is valid', () => {
  const places = [{ place: 'Union County', location: null, source_path: 'business/info.md', folder_text: 'Union County' }];
  const run = check(writeFile('sab', { ...VALID, scope: { places }, conflicts: [], entries: [{ ...ENTRY, place: 'Union County' }] }));
  expect(run).toEqual({ exitCode: 0, stdout: 'usable', stderr: '' });
});

test('missing file fails FILE_MISSING', () => {
  expectFailure(path.join(TEMP, 'absent.md'), 'FILE_MISSING');
});

test('no frontmatter fails NO_FRONTMATTER', () => {
  expectFailure(writeText('no-frontmatter', '# Local facts\n'), 'NO_FRONTMATTER');
});

test('broken YAML fails FRONTMATTER_INVALID', () => {
  expectFailure(writeText('bad-yaml', '---\nbuilt: [2026\n---\n'), 'FRONTMATTER_INVALID');
});

test('missing top-level field fails FIELD_MISSING', () => {
  const { conflicts: _dropped, ...partial } = VALID;
  expectFailure(writeFile('no-conflicts', partial), 'FIELD_MISSING');
});

test('empty scope.places fails NO_PLACES', () => {
  expectFailure(writeFile('no-places', { ...VALID, scope: { places: [] }, conflicts: [], entries: [] }), 'NO_PLACES');
});

test('entry place outside scope fails PLACE_UNKNOWN', () => {
  expectFailure(writeFile('unknown-place', withEntries([{ ...ENTRY, place: 'Madison' }])), 'PLACE_UNKNOWN');
});

test('unknown entry type fails UNKNOWN_TYPE', () => {
  expectFailure(writeFile('unknown-type', withEntries([{ ...ENTRY, type: 'weather' }])), 'UNKNOWN_TYPE');
});

test('duplicate entry id fails DUPLICATE_ID', () => {
  expectFailure(writeFile('duplicate-id', withEntries([ENTRY, { ...ENTRY, statement: 'Another fact.' }])), 'DUPLICATE_ID');
});

test('non-https entry url fails URL_NOT_HTTPS', () => {
  expectFailure(writeFile('http-url', withEntries([{ ...ENTRY, url: 'http://example.com/summit' }])), 'URL_NOT_HTTPS');
});

test('entry missing excerpt fails ENTRY_FIELD_MISSING', () => {
  const { excerpt: _dropped, ...partial } = ENTRY;
  expectFailure(writeFile('no-excerpt', withEntries([partial])), 'ENTRY_FIELD_MISSING');
});

test('entry missing qualifications.time fails ENTRY_FIELD_MISSING', () => {
  expectFailure(writeFile('no-time', withEntries([{ ...ENTRY, qualifications: { place: 'Summit, NJ' } }])), 'ENTRY_FIELD_MISSING');
});

test('conflict missing outside_url fails CONFLICT_FIELD_MISSING', () => {
  const { outside_url: _dropped, ...partial } = CONFLICT;
  expectFailure(writeFile('conflict-missing', { ...VALID, conflicts: [partial] }), 'CONFLICT_FIELD_MISSING');
});

test('a thin space in an excerpt fails INVISIBLE_CHARACTER naming the line and code point', () => {
  const file = writeFile('thin-space', withEntries([{ ...ENTRY, excerpt: 'Built c. 1760.' }]));
  expectFailure(file, 'INVISIBLE_CHARACTER');
  expect(check(file).stderr).toContain('U+2009');
});
