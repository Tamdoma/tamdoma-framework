/**
 * context-pages.ts Test
 *
 * Covers the pager contract on synthetic builds:
 * - paginate returns PAGE_COUNT pages that join back to the input byte-exact,
 *   each at most PAGE_SIZE, each ending in a fingerprint line naming its page
 *   number, the full build length, and the same sha256 across pages
 * - a line that would be bisected at the PAGE_USABLE boundary instead starts
 *   the next page; the cut lands on the last earlier newline
 * - pages past the end of a short build contain only their fingerprint line
 * - checkFit emits handoff-over-limit, line-over-page, context-over-limit in
 *   that order where several apply; formatRefusal carries reason, skill, lane,
 *   size, pages_needed and max_pages
 * - the CLI refuses an over-limit handoff with exit 1, empty stdout and one
 *   structured stderr line; --page outside 1..10 exits 2
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import {
  PAGE_COUNT,
  PAGE_SIZE,
  PAGE_USABLE,
  FINGERPRINT_PATTERN,
  checkFit,
  formatRefusal,
  paginate,
  pageBody,
} from '../../skills/_shared/scripts/context-pages';

const repoRoot = path.resolve(__dirname, '../../..');
const script = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'context-pages-spec-'));

afterAll(() => fs.rmSync(specRoot, { recursive: true, force: true }));

interface RunResult { code: number; stdout: string; stderr: string }

function run(args: string[], opts: { specRoot?: string; cwd?: string; env?: Record<string, string> } = {}): RunResult {
  const proc = Bun.spawnSync(['bun', script, ...args], {
    cwd: opts.cwd ?? repoRoot,
    env: { ...process.env, ...opts.env, TAMDOMA_TEST_SPEC_ROOT: opts.specRoot ?? specRoot },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return {
    code: proc.exitCode,
    stdout: proc.stdout.toString(),
    stderr: proc.stderr.toString(),
  };
}

// Several PAGE_USABLE of unique numbered lines; no line approaches the limit.
function mkMultiPageBuild(): string {
  const lines: string[] = [];
  for (let i = 0; i < 3000; i++) lines.push(`line-${i.toString().padStart(5, '0')}-${'x'.repeat(80)}`);
  return lines.join('\n') + '\n';
}

const lastLine = (page: string): string => page.slice(page.lastIndexOf('\n') + 1);

function mustPaginate(build: string): string[] {
  const paged = paginate(build);
  if (paged.status !== 'ok') throw new Error(`paginate failed: ${paged.reason} at line ${paged.lineIndex}`);
  return paged.pages;
}

test('pages join byte-exact, stay under PAGE_SIZE, carry a shared fingerprint', () => {
  const build = mkMultiPageBuild();
  const pages = mustPaginate(build);
  expect(pages.length === PAGE_COUNT, `expected ${PAGE_COUNT} pages, got ${pages.length}`).toBeTruthy();
  const shas = new Set<string>();
  pages.forEach((page, i) => {
    expect(page.length <= PAGE_SIZE, `page ${i + 1} is ${page.length} chars, over PAGE_SIZE ${PAGE_SIZE}`).toBeTruthy();
    const last = lastLine(page);
    expect(FINGERPRINT_PATTERN.test(last), `page ${i + 1} last line is not a fingerprint: ${last}`).toBeTruthy();
    expect(last.includes(`page ${i + 1} of ${PAGE_COUNT}`), `page ${i + 1} fingerprint names wrong page: ${last}`).toBeTruthy();
    expect(last.includes(`length=${build.length}`), `page ${i + 1} fingerprint names wrong length: ${last}`).toBeTruthy();
    const m = /sha256=([0-9a-f]{64})/.exec(last);
    if (m === null) throw new Error(`page ${i + 1} fingerprint missing sha256`);
    shas.add(m[1]);
  });
  expect(shas.size === 1, `sha256 differs across pages: ${[...shas].join(', ')}`).toBeTruthy();
  const joined = pages.map(pageBody).join('');
  expect(joined === build, 'page bodies do not join back to the input').toBeTruthy();
});

test('a line spanning the PAGE_USABLE boundary starts the next page', () => {
  const longLine = 'y'.repeat(PAGE_USABLE - 1);
  const build = `a\n${longLine}\nb\n`;
  const bodies = mustPaginate(build).map(pageBody);
  expect(bodies[0] === 'a\n', `page 1 should hold only the first line, got ${bodies[0].length} chars`).toBeTruthy();
  expect(bodies[1] === `${longLine}\n`, 'page 2 should hold the long line whole').toBeTruthy();
  expect(bodies.join('') === build, 'bodies do not join back to the input').toBeTruthy();
});

test('pages past the end of a short build are the fingerprint line alone', () => {
  const build = 'hello\nworld\n';
  const pages = mustPaginate(build);
  expect(pages.length === PAGE_COUNT, `expected ${PAGE_COUNT} pages, got ${pages.length}`).toBeTruthy();
  for (let i = 1; i < PAGE_COUNT; i++) {
    expect(pageBody(pages[i]) === '', `page ${i + 1} should have an empty body`).toBeTruthy();
    expect(FINGERPRINT_PATTERN.test(pages[i]), `page ${i + 1} is not only a fingerprint: ${pages[i]}`).toBeTruthy();
  }
});

test('checkFit refuses in fixed order handoff, line, context', () => {
  const overLimitHandoff = 'h'.repeat(PAGE_COUNT * PAGE_SIZE + 1);
  const longLineText = 'x'.repeat(PAGE_USABLE + 1);
  // Short-line text over the whole budget: many pages, no line over PAGE_USABLE.
  const overLimitText = 'line\n'.repeat(PAGE_COUNT * PAGE_USABLE);

  const all = checkFit({ skill: 'test-skill', route: 'default', batch: null, handoffText: overLimitHandoff, text: overLimitText + longLineText });
  expect(JSON.stringify(all.map((f) => f.reason)) === JSON.stringify(['handoff-over-limit', 'line-over-page', 'context-over-limit']),
    `ordered failures, got: ${all.map((f) => f.reason).join(', ')}`).toBeTruthy();

  const lineOnly = checkFit({ skill: 'test-skill', route: 'default', batch: null, handoffText: 'ok', text: longLineText });
  expect(lineOnly.length === 1 && lineOnly[0].reason === 'line-over-page' && lineOnly[0].size === longLineText.length,
    `line-over-page only, got: ${JSON.stringify(lineOnly)}`).toBeTruthy();

  const ctxOnly = checkFit({ skill: 'test-skill', route: null, batch: 'write-batch', handoffText: 'ok', text: overLimitText });
  expect(ctxOnly.length === 1 && ctxOnly[0].reason === 'context-over-limit' && ctxOnly[0].size === overLimitText.length,
    `context-over-limit only, got: ${JSON.stringify(ctxOnly)}`).toBeTruthy();
});

test('formatRefusal carries reason, skill, lane, size, pages_needed, max_pages', () => {
  const line = formatRefusal({ reason: 'context-over-limit', skill: 'test-skill', route: 'default', batch: null, size: 12345, pagesNeeded: 11 });
  for (const part of ['reason=context-over-limit', 'skill=test-skill', 'route=default', 'size=12345', 'pages_needed=11', `max_pages=${PAGE_COUNT}`]) {
    expect(line.includes(part), `refusal line missing ${part}: ${line}`).toBeTruthy();
  }
  const batchLine = formatRefusal({ reason: 'line-over-page', skill: 'write-batch', route: null, batch: 'write-batch', size: 5, pagesNeeded: 1 });
  expect(batchLine.includes('batch=write-batch'), `batch lane missing: ${batchLine}`).toBeTruthy();
});

test('CLI refuses an over-limit handoff: exit 1, empty stdout, one stderr line', () => {
  const handoff = path.join(specRoot, 'oversized-handoff.json');
  fs.writeFileSync(
    handoff,
    JSON.stringify({
      $schema: 'handoff-v1',
      mode: 'direct',
      skill: 'dev-build-astro',
      route: 'default',
      objective: 'x'.repeat(PAGE_COUNT * PAGE_SIZE + 1),
    })
  );
  const r = run(['dev-build-astro', handoff, '--page', '1']);
  expect(r.code === 1, `expected exit 1, got ${r.code}: ${r.stderr}`).toBeTruthy();
  expect(r.stdout === '', `stdout must be empty on refusal, got ${r.stdout.length} chars`).toBeTruthy();
  const stderrLines = r.stderr.split('\n').filter((l) => l !== '');
  expect(
    stderrLines.length === 1 && stderrLines[0].startsWith('inject-context: reason='),
    `expected one structured stderr line, got: ${r.stderr}`
  ).toBeTruthy();
});

test('CLI --page outside 1..PAGE_COUNT exits 2', () => {
  const handoff = path.join(specRoot, 'small-handoff.json');
  fs.writeFileSync(handoff, JSON.stringify({ $schema: 'handoff-v1', mode: 'direct', skill: 'dev-build-astro', objective: 'test' }));
  const r = run(['dev-build-astro', handoff, '--page', '11']);
  expect(r.code === 2, `expected exit 2, got ${r.code}: ${r.stderr}`).toBeTruthy();
});

test('dropping one char across a page boundary breaks the join', () => {
  const build = mkMultiPageBuild();
  const bodies = mustPaginate(build).map(pageBody);
  const corrupted = [bodies[0], bodies[1].slice(1), ...bodies.slice(2)].join('');
  expect(corrupted === build, 'off-by-one join should differ from the input').toBeFalsy();
  expect(bodies.join('') === build, 'unmodified join should equal the input').toBeTruthy();
});
