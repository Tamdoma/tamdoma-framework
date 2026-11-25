/**
 * batch-library-map.test.ts
 *
 * Done-criteria proofs of the batch-library-map leaf: a batch worker's
 * libraries come from the parent's context_loading map (always, then each
 * selected subroutine's entry, deduplicated in encounter order), never from
 * a batch.libraries key and never from the parent's full-mode set.
 *
 * The render boundary is the real buildSlotRender on handoff files written
 * into an os.tmpdir() folder; assertions name the ordered ## Library: and
 * ## Subroutine: section headers.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { load } from 'js-yaml';
import { buildSlotRender, type BuildResult } from '../../skills/_shared/scripts/context-build';

const repoRoot = path.resolve(__dirname, '../../..');
const filesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'batch-library-map-'));
afterAll(() => {
  fs.rmSync(filesDir, { recursive: true, force: true });
});

const writeHandoff = (name: string, skill: string, items: Record<string, unknown>[]): string => {
  const file = path.join(filesDir, name + '.json');
  fs.writeFileSync(
    file,
    JSON.stringify(
      {
        $schema: 'handoff-v1',
        id: 'blm-' + name,
        skill,
        mode: 'direct',
        inputs: {},
        outputs: { log_path: '/.spec/x/log.md' },
        work: { items },
      },
      null,
      2
    ) + '\n'
  );
  return file;
};

const build = (handoff: string): Extract<BuildResult, { status: 'ok' }> => {
  const r = buildSlotRender('meta-batch-slot-1', handoff);
  if (r.status !== 'ok') {
    throw new Error('slot render failed: ' + r.reason);
  }
  return r;
};

const headers = (text: string, prefix: string): string[] =>
  text.split('\n').filter((l) => l.startsWith(prefix)).map((l) => l.slice(prefix.length));

const libraries = (text: string): string[] => headers(text, '## Library: ');
const subroutines = (text: string): string[] => headers(text, '## Subroutine: ');

const ASTRO = 'libraries/astro-syntax-quickref.md';
const SEP = 'libraries/content-separation-patterns.md';
const ISLANDS = 'libraries/islands-patterns.md';
const SEO = 'libraries/seo-structured-data.md';
const FIDELITY = '../_shared/libraries/html-artifact-fidelity.md';

// Today's assembled page-assembly print set: always, then the eight files the
// page-assembly worker has carried since the fidelity fix, in this order.
const ASSEMBLE_LIBS = [
  ASTRO,
  'libraries/content-collections-guide.md',
  SEP,
  ISLANDS,
  'libraries/mockup-to-components-guide.md',
  SEO,
  'libraries/schema-graph-rendering.md',
  'libraries/prohibitions.md',
  FIDELITY,
];
const EXTRACT_LIBS = [ASTRO, SEP];
const ANNOTATION_LIBS = [ASTRO, SEP, ISLANDS, SEO];
const RULE_PACKS = [
  'libraries/rules/architecture.md',
  'libraries/rules/design.md',
  'libraries/rules/development.md',
  'libraries/rules/meta.md',
  'libraries/rules/testing.md',
  'libraries/rules/writing.md',
];

const ASSEMBLE_HANDOFF = path.join(
  repoRoot,
  '.claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json'
);
// The extract handoff is synthetic: the writer-proof recording it was read
// from is deleted with the website extraction lane (remove-agent-extraction
// criterion 7). The library print depends on the skill and item keys only.
const EXTRACT_HANDOFF = writeHandoff('extract-recorded', 'dev-extract-batch', [
  { unit_id: 'water-heater-repair', unit_type: 'page', spec_path: 'spec.md', path: 'out.json', output_path: 'out.json', context_paths: ['composition.json'] },
  { unit_id: 'water-heater-plans', unit_type: 'page', spec_path: 'spec.md', path: 'out.json', output_path: 'out.json', context_paths: ['composition.json'] },
]);

// Criteria 1 and 3: a create batch prints always first, then the selected
// subroutine libraries in first-met order; the recorded handoffs keep
// today's nine and two library sections.
test('create batches render always then the parent map libraries (criteria 1, 3)', () => {
  expect(libraries(build(ASSEMBLE_HANDOFF).text), 'assemble recorded handoff').toEqual(ASSEMBLE_LIBS);
  expect(libraries(build(EXTRACT_HANDOFF).text), 'extract recorded handoff').toEqual(EXTRACT_LIBS);
});

// Criterion 2: an empty work.items selects no subroutine, so the batch gets
// the always set only and never the parent's full-mode libraries.
test('a batch with no work items prints the always set only (criterion 2)', () => {
  for (const [worker, want] of [
    ['dev-assemble-batch', [ASTRO]],
    ['dev-extract-batch', [ASTRO]],
    ['test-check-batch', []],
  ] as const) {
    const r = build(writeHandoff('empty-' + worker, worker, []));
    expect(libraries(r.text), worker + ' empty-items libraries').toEqual([...want]);
  }
});

// Criteria 1 and 5: a repair unit maps through batch.repairs; a unit carrying
// both unit_type and repair selects both subroutines, and an untyped repair
// selects only the repair entry's libraries.
test('repairs take the parent map entry; typed repairs select both subroutines (criteria 1, 5)', () => {
  const ann = (extra: Record<string, unknown>) => ({ unit_id: 'a', repair: { kind: 'site_annotations' }, ...extra });
  const failing = () => ({ unit_id: 'f', repair: { kind: 'failing_checks' } });
  const rendered = () => ({ unit_id: 'r', repair: { kind: 'rendered_review' } });
  const missing = (extra: Record<string, unknown>) => ({
    unit_id: 'm',
    repair: { kind: 'missing_fields' },
    // dev-extract-batch declares batch.reads.repair; the keys must be present.
    spec_path: '/.temp/blm-extract.md',
    path: '/.temp/blm-extract.md',
    context_paths: ['/.temp/blm-extract.md'],
    ...extra,
  });

  const untyped = build(writeHandoff('ann-untyped', 'dev-assemble-batch', [ann({})]));
  expect(libraries(untyped.text), 'untyped site_annotations repair').toEqual(ANNOTATION_LIBS);

  const typed = build(writeHandoff('ann-typed', 'dev-assemble-batch', [ann({ unit_type: 'page' })]));
  expect(libraries(typed.text), 'typed site_annotations repair').toEqual(ASSEMBLE_LIBS);
  const typedSubs = subroutines(typed.text);
  expect(typedSubs.includes('phases/page-assembly'), 'unit_type subroutine selected').toBe(true);
  expect(typedSubs.includes('targeted/apply-site-annotations'), 'repair subroutine selected').toBe(true);
  expect(new Set(libraries(typed.text)).size === libraries(typed.text).length, 'each file once').toBe(true);

  for (const [name, item] of [
    ['failing-checks', failing()],
    ['rendered-review', rendered()],
  ] as const) {
    const r = build(writeHandoff(name, 'dev-assemble-batch', [item]));
    expect(libraries(r.text), name + ' repair').toEqual(ASSEMBLE_LIBS);
  }

  const miss = build(writeHandoff('missing-fields', 'dev-extract-batch', [missing({})]));
  expect(libraries(miss.text), 'untyped missing_fields repair').toEqual(EXTRACT_LIBS);
  const missTyped = build(writeHandoff('missing-fields-typed', 'dev-extract-batch', [missing({ unit_type: 'page' })]));
  expect(libraries(missTyped.text), 'typed missing_fields repair').toEqual(EXTRACT_LIBS);
  const missSubs = subroutines(missTyped.text);
  expect(missSubs.includes('phases/content-extraction'), 'extract unit_type subroutine selected').toBe(true);
  expect(missSubs.includes('targeted/missing-fields'), 'extract repair subroutine selected').toBe(true);
});

// Criterion 4: check workers take libraries from the parent map, so the
// empty-entry kinds get no rule pack and category-rules keeps all six once.
test('check batches take libraries from the parent map entries (criterion 4)', () => {
  const unit = (t: string) => ({ unit_id: 'u-' + t, unit_type: t });
  for (const [types, want] of [
    [['universal'], []],
    [['quality-criteria'], []],
    [['category-rules'], RULE_PACKS],
    [['universal', 'category-rules', 'quality-criteria'], RULE_PACKS],
  ] as const) {
    const r = build(writeHandoff('check-' + types.join('+'), 'test-check-batch', types.map(unit)));
    expect(libraries(r.text), 'check batch ' + types.join('+')).toEqual([...want]);
  }
});

// Criterion 6: no frontmatter declares batch.libraries and no code reads it,
// found by YAML shape and by the literal string.
test('no batch.libraries declaration or reader remains (criterion 6)', () => {
  // YAML shape: every SKILL.md frontmatter in the repo (workers, parents,
  // fixtures) has no libraries key under batch.
  const skillMds: string[] = [];
  const collect = (dir: string): void => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory() && e.name !== 'node_modules') collect(p);
      else if (e.isFile() && e.name === 'SKILL.md') skillMds.push(p);
    }
  };
  collect(path.join(repoRoot, '.claude'));
  const shapeBad: string[] = [];
  for (const file of skillMds) {
    const m = /^---\n([\s\S]*?)\n---/.exec(fs.readFileSync(file, 'utf8'));
    if (!m) continue;
    let fm: unknown;
    try {
      fm = load(m[1]);
    } catch {
      continue;
    }
    const batch = (fm as { batch?: unknown })?.batch;
    if (typeof batch === 'object' && batch !== null && 'libraries' in batch) {
      shapeBad.push(path.relative(repoRoot, file));
    }
  }
  expect(shapeBad, 'SKILL.md files still declaring batch.libraries').toEqual([]);

  // Shape by text: batch: blocks in any source or test file may not name a
  // libraries key (catches synthetic frontmatter the YAML walk cannot see).
  const shapeText =
    /(?<![-\w/])batch:\s*(?!\/)(?:\{[^}\n]*libraries|\n(?:\s{2,}[^\s\n][^\n]*\n)*?\s{2,}libraries\s*:)/;
  const literal = /batch\?*\.libraries/;
  const codeBad: string[] = [];
  const self = path.resolve(__filename);
  const scan = (dir: string): void => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name !== 'node_modules') scan(p);
      } else if (/\.(ts|js|sh|md)$/.test(e.name) && p !== self) {
        const src = fs.readFileSync(p, 'utf8');
        if (literal.test(src) || shapeText.test(src)) codeBad.push(path.relative(repoRoot, p));
      }
    }
  };
  scan(path.join(repoRoot, '.claude'));
  expect(codeBad, 'files still reading or declaring batch.libraries').toEqual([]);
});

// Criterion 7: replay-injection.sh agrees with the builder for the recorded
// handoffs and a check handoff, and removes its own temporary files.
test('replay-injection matches and leaves no temp file (criterion 7)', () => {
  const script = path.join(repoRoot, '.claude/skills/_shared/scripts/replay-injection.sh');
  const checkHandoff = writeHandoff('replay-check', 'test-check-batch', [{ unit_id: 'c', unit_type: 'universal' }]);
  for (const [name, handoff] of [
    ['assemble', ASSEMBLE_HANDOFF],
    ['extract', EXTRACT_HANDOFF],
    ['check-universal', checkHandoff],
  ] as const) {
    const tmpHome = fs.mkdtempSync(path.join(filesDir, 'replay-tmp-' + name + '-'));
    const proc = Bun.spawnSync(['bash', script, handoff], {
      cwd: repoRoot,
      stdout: 'pipe',
      stderr: 'pipe',
      env: { ...process.env, TMPDIR: tmpHome },
    });
    const stdout = proc.stdout.toString();
    expect(proc.exitCode === 0, name + ' replay exited ' + proc.exitCode + ': ' + proc.stderr.toString()).toBe(true);
    expect(stdout.includes('MATCH'), name + ' replay printed no MATCH: ' + stdout).toBe(true);
    const leftovers = fs.readdirSync(tmpHome);
    expect(leftovers, name + ' replay left temp files: ' + leftovers.join(', ')).toEqual([]);
  }
});
