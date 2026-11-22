/**
 * check-review-edit-selection Test
 *
 * Review selection (leaf unit-inventory-reconcile criterion 3):
 * check-review-edit.ts --units <id>[,<id>...] resolves unit ids to page files
 * through manifest.yaml beside the target, records and checks only those
 * pages for the website lane, and leaves today's whole-directory behavior
 * untouched when no selection is passed.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { createScratchRepo } from './harness/scratch-repo';

const repoRoot = path.resolve(__dirname, '../../..');
const script = path.join(repoRoot, '.claude/skills/write-review-copy/scripts/check-review-edit.ts');
const scratch = createScratchRepo('check-review-edit-');
const fixtureRoot = path.join(scratch.root, '.temp/check-review-edit-test');

interface RunResult { code: number; stdout: string; stderr: string }

function run(args: string[]): RunResult {
  const proc = Bun.spawnSync(['bun', script, ...args], {
    cwd: scratch.root,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, CLAUDE_PROJECT_DIR: scratch.root },
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

// review-edit-guards: the hero carries a body line; a heading-only section is
// a section_blank finding now, and this fixture asserts unrelated outcomes.
const pageText = (title: string, extra = ''): string => [
  '---',
  'title: ' + title,
  '---',
  '',
  '<!-- section: hero -->',
  '# ' + title,
  'A line of body copy.',
  '<!-- /section -->',
  '',
  '<!-- METADATA -->',
  '',
  extra,
].join('\n');

interface Site { dir: string; target: string; record: string }

// Two-page website fixture with a manifest beside the pages dir mapping unit
// ids to page paths, matching the writer output_dir layout.
function buildSite(name: string): Site {
  const dir = path.join(fixtureRoot, name);
  fs.rmSync(dir, { recursive: true, force: true });
  const target = path.join(dir, 'out');
  fs.mkdirSync(path.join(target, 'core-pages'), { recursive: true });
  fs.writeFileSync(path.join(target, 'core-pages', 'a.md'), pageText('A'));
  fs.writeFileSync(path.join(target, 'core-pages', 'b.md'), pageText('B'));
  fs.writeFileSync(path.join(target, 'manifest.yaml'), [
    'output_dir: ' + target,
    'units:',
    '  - unit_id: a',
    '    path: core-pages/a.md',
    '  - unit_id: b',
    '    path: core-pages/b.md',
    '',
  ].join('\n'));
  return { dir, target, record: path.join(dir, 'before.json') };
}

fs.rmSync(fixtureRoot, { recursive: true, force: true });
afterAll(() => scratch.cleanup());

test('record --units stores only the selected page; check under the same selection ignores sibling drift', () => {
  const s = buildSite('selected');
  const rec = run(['record', 'website', s.target, s.record, '--units', 'a']);
  expect(rec.code, 'record exited ' + rec.code + ': ' + rec.stderr).toBe(0);
  const record = JSON.parse(fs.readFileSync(s.record, 'utf8')) as { pages: Record<string, unknown> };
  expect(Object.keys(record.pages)).toEqual(['core-pages/a.md']);

  // Drift b's frontmatter and add a new page: the selection must not see either.
  fs.writeFileSync(path.join(s.target, 'core-pages', 'b.md'), pageText('B changed'));
  fs.writeFileSync(path.join(s.target, 'core-pages', 'e.md'), pageText('E'));
  const chk = run(['check', 'website', s.target, s.record, '--units', 'a']);
  expect(chk.code, 'check exited ' + chk.code + ': ' + chk.stdout + chk.stderr).toBe(0);
  expect(chk.stdout).not.toContain('REVIEW_EDIT_FINDING');
});

test('no selection records the whole pages directory and check flags unselected-page drift', () => {
  const s = buildSite('whole');
  const rec = run(['record', 'website', s.target, s.record]);
  expect(rec.code, 'record exited ' + rec.code + ': ' + rec.stderr).toBe(0);
  const record = JSON.parse(fs.readFileSync(s.record, 'utf8')) as { pages: Record<string, unknown> };
  expect(Object.keys(record.pages).sort()).toEqual(['core-pages/a.md', 'core-pages/b.md']);

  fs.writeFileSync(path.join(s.target, 'core-pages', 'b.md'), pageText('B changed'));
  const chk = run(['check', 'website', s.target, s.record]);
  expect(chk.code, 'check must flag b drift: ' + chk.stdout).toBe(1);
  expect(chk.stdout).toContain('REVIEW_EDIT_FINDING');
  expect(chk.stdout).toContain('core-pages/b.md');
});

test('record --units with an id absent from the manifest refuses before scanning', () => {
  const s = buildSite('unknown');
  const rec = run(['record', 'website', s.target, s.record, '--units', 'zzz']);
  expect(rec.code !== 0, 'must refuse: ' + rec.stdout).toBe(true);
  expect(fs.existsSync(s.record), 'no record file written').toBe(false);
});
