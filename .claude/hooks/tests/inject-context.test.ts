/**
 * inject-context.ts Test
 *
 * Covers the skill-lane injector contract:
 * - direct-mode handoff carrying `route: default` prints
 *   Principles/Quick reference/Library/Subroutine sections in order
 * - blueprint handoff resolves the phase's declared subroutine list via the
 *   shared effective-phase lookup over a per-test spec root
 * - an extension-inserted phase resolves its own declared route
 * - unknown route, unknown phase, and missing listed files exit non-zero
 * - blueprint resolution uses the script root, not cwd or CLAUDE_PROJECT_DIR
 * - dev-build-astro `default` prints only `always` + route-mapped libraries,
 *   never the `targets.full` set
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';
import { load } from 'js-yaml';

const repoRoot = path.resolve(__dirname, '../../..');
const script = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'inject-context-spec-'));

function writeHandoff(body: Record<string, unknown>, rootDir: string = specRoot): string {
  const file = path.join(rootDir, `handoff-${Math.random().toString(36).slice(2)}.json`);
  fs.writeFileSync(file, JSON.stringify({ $schema: 'handoff-v1', mode: 'direct', inputs: {}, outputs: {}, ...body }));
  return file;
}

function mkSpecRoot(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), `inject-context-${prefix}-`));
}

function writeState(rootDir: string, frontmatter: string, ...segments: string[]): void {
  const dir = path.join(rootDir, ...segments, 'orchestrator');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'state.md'), `---\n${frontmatter}\n---\n`);
}

function writeBlueprintState(rootDir: string, blueprint: string, selectedExtensionIds?: string[], ...segments: string[]): void {
  const selection = selectedExtensionIds
    ? `selected_extension_ids: [${selectedExtensionIds.join(', ')}]\n`
    : '';
  writeState(rootDir, `mode: blueprint\nblueprint: ${blueprint}\n${selection}`, ...segments);
}

function writeBlueprintHandoff(
  rootDir: string,
  body: { blueprint: string; phase: string; skill: string; route?: string }
): string {
  return writeHandoff(
    {
      mode: 'blueprint',
      blueprint: body.blueprint,
      phase: body.phase,
      skill: body.skill,
      ...(body.route ? { route: body.route } : {}),
      objective: 'test',
    },
    rootDir
  );
}

interface RunResult { code: number; stdout: string; stderr: string }

function run(
  args: string[],
  opts: { specRoot?: string; cwd?: string; env?: Record<string, string>; script?: string } = {}
): RunResult {
  const proc = Bun.spawnSync(['bun', opts.script ?? script, ...args], {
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

const sectionTitles = (stdout: string): string[] =>
  stdout.split(/\n---\n+/).map((s) => s.split('\n')[0].trim()).filter((l) => l.startsWith('## '));

test('direct-mode handoff resolves default route with ordered sections', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test', route: 'default' });
  const r = run(['dev-build-astro', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const titles = sectionTitles(r.stdout);
  expect(titles[0] === '## Handoff', `first section is Handoff, got ${titles[0]}`).toBeTruthy();
  expect(titles.includes('## Quick reference'), 'missing Quick reference').toBeTruthy();
  expect(titles.includes('## Subroutine: phases/whole-skill-default'), 'missing default subroutine').toBeTruthy();
});

test('default route prints always + route-mapped libraries, not targets.full', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test', route: 'default' });
  const r = run(['arch-create-ia', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const libs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Library:'));
  expect(libs.includes('## Library: libraries/location-page-guide.md'), `missing route-mapped library: ${libs.join(', ')}`).toBeTruthy();
  expect(libs.includes('## Library: libraries/geo-hierarchy-guide.md'), 'missing route-mapped library').toBeTruthy();
  expect(!libs.includes('## Library: libraries/content-hub-guide.md'), 'targets.full-only library leaked into default route').toBeTruthy();
  expect(!libs.includes('## Library: libraries/ecommerce-ia-guide.md'), 'targets.full-only library leaked into default route').toBeTruthy();
});

test('blueprint handoff on a routeless phase of a routes-less skill is exempt', () => {
  const root = mkSpecRoot('pitch');
  writeBlueprintState(root, 'pitch/client-pitch-presentation');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'pitch/client-pitch-presentation',
    phase: 'pitch-copy',
    skill: 'write-draft-pitch-copy',
  });
  const r = run(['write-draft-pitch-copy', handoff], { specRoot: root });
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  expect(sectionTitles(r.stdout)[0] === '## Handoff', `first section is Handoff, got ${r.stdout}`).toBeTruthy();
});

test('blueprint handoff route override beats the phase route', () => {
  const root = mkSpecRoot('seo');
  writeBlueprintState(root, 'seo/technical-seo-audit');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'seo/technical-seo-audit',
    phase: 'seo-spider-crawl',
    skill: 'test-audit-technical-seo',
    route: 'setup',
  });
  const r = run(['test-audit-technical-seo', handoff], { specRoot: root });
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const titles = sectionTitles(r.stdout);
  expect(titles.includes('## Subroutine: phases/whole-skill-setup'), `expected setup route subroutine: ${titles.join(', ')}`).toBeTruthy();
  expect(!titles.includes('## Subroutine: phases/whole-skill-crawl'), `override leaked phase route subroutine: ${titles.join(', ')}`).toBeTruthy();
});

test('direct handoff without route refuses, listing routes and subroutines', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['dev-build-astro', handoff]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('no route'), `stderr should name the refusal: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('default (phases/whole-skill-default)'), `stderr should list route with subroutine names: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('apply-change (targeted/apply-change'), `stderr should list every route: ${r.stderr}`).toBeTruthy();
});

test('inserted extension phase resolves its declared route', () => {
  const root = mkSpecRoot('fixture');
  writeBlueprintState(root, 'global/fixture-extension-proof', ['fixture-extension-proof']);
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-evidence-capture',
    skill: 'test-verify',
  });
  const r = run(['test-verify', handoff], { specRoot: root });
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  expect(r.stdout.includes('## Subroutine: verify/render-coverage'), `missing inserted-phase subroutine: ${sectionTitles(r.stdout).join(', ')}`).toBeTruthy();
  expect(!r.stdout.includes('verify/image-coverage'), 'default-route subroutine leaked into the fixture-final route').toBeTruthy();
});

test('blueprint phase resolves its declared route over effective phases', () => {
  const root = mkSpecRoot('seo');
  writeBlueprintState(root, 'website/local-business-website');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'website/local-business-website',
    phase: 'seo-planning',
    skill: 'test-audit-technical-seo',
  });
  const r = run(['test-audit-technical-seo', handoff], { specRoot: root });
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const subs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Subroutine:'));
  expect(subs.includes('## Subroutine: planning/meta-tag-generation'), `missing planning-local subroutine: ${subs.join(', ')}`).toBeTruthy();
  expect(subs.includes('## Subroutine: planning/schema-recommendation'), `missing planning-local subroutine: ${subs.join(', ')}`).toBeTruthy();
});

test('blueprint resolution without state exits non-zero naming the missing state', () => {
  const root = mkSpecRoot('empty');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'local-business-website',
    phase: 'seo-planning',
    skill: 'test-audit-technical-seo',
  });
  const r = run(['test-audit-technical-seo', handoff], { specRoot: root });
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('missing-state'), `stderr should name the reason: ${r.stderr}`).toBeTruthy();
});

test('handoff blueprint that disagrees with state exits non-zero naming both', () => {
  const root = mkSpecRoot('mismatch');
  writeBlueprintState(root, 'website/local-business-website');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-final-check',
    skill: 'test-verify',
  });
  const r = run(['test-verify', handoff], { specRoot: root });
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('global/fixture-extension-proof'), `stderr should name the handoff blueprint: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('local-business-website'), `stderr should name the state blueprint: ${r.stderr}`).toBeTruthy();
});

test('direct-mode handoff carrying blueprint and phase exits non-zero naming the mode', () => {
  const root = mkSpecRoot('direct-carry');
  writeBlueprintState(root, 'website/local-business-website');
  const handoff = writeHandoff(
    { blueprint: 'website/local-business-website', phase: 'seo-planning', skill: 'test-audit-technical-seo', objective: 'test' },
    root
  );
  const r = run(['test-audit-technical-seo', handoff], { specRoot: root });
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('"direct"'), `stderr should name the mode: ${r.stderr}`).toBeTruthy();
});

test('blueprint resolution uses the script root over cwd and CLAUDE_PROJECT_DIR', () => {
  const root = mkSpecRoot('script-root');
  writeState(root, 'workspace: global');
  writeBlueprintState(root, 'global/fixture-extension-proof', ['fixture-extension-proof'], 'workspaces', 'global');
  const decoy = mkSpecRoot('decoy');
  // check-batch-reads resolves its root via `git rev-parse` at module load;
  // a temp decoy project root must sit inside a git repo for the run to reach it.
  Bun.spawnSync(['git', '-C', decoy, 'init', '-q', '--initial-branch=main']);
  const decoyGlobal = path.join(decoy, '.claude', 'workspaces', 'global');
  fs.mkdirSync(path.join(decoyGlobal, 'blueprints'), { recursive: true });
  fs.writeFileSync(
    path.join(decoyGlobal, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_artifact_root: null\ndefault_planning_root: .spec/workspaces/global/\n'
  );
  fs.writeFileSync(
    path.join(decoyGlobal, 'blueprints', 'fixture-extension-proof.md'),
    [
      '---',
      'name: fixture-extension-proof',
      'version: "1.0.0"',
      'type: blueprint',
      'workspace_package: global',
      'workspace_scope: global',
      'artifact_root: fixture-extension-proof/',
      'planning_root: .spec/workspaces/global/',
      'phases:',
      '  - name: fixture-setup',
      '    skill: manual',
      '    checkpoint: false',
      '  - name: fixture-final-check',
      '    skill: test-verify',
      '    checkpoint: false',
      '    route: fixture-final',
      'extension_points:',
      '  - after_phase: fixture-setup',
      '    extension_ids:',
      '      - fixture-extension-proof',
      '---',
      '',
      '# Decoy blueprint without the inserted phases',
      '',
    ].join('\n')
  );
  const decoyExtension = path.join(decoy, '.claude', 'extensions', 'fixture-extension-proof');
  fs.mkdirSync(decoyExtension, { recursive: true });
  fs.writeFileSync(path.join(decoyExtension, 'extension.md'), '# Decoy extension\n');
  fs.writeFileSync(
    path.join(decoyExtension, 'extension.yaml'),
    [
      'id: fixture-extension-proof',
      'version: "1.0.0"',
      'description: Decoy extension lacking the inserted phase.',
      'activation_mode: insert-or-skip',
      'nesting: forbidden',
      'phases:',
      '  - name: decoy-phase',
      '    skill: test-verify',
      '    checkpoint: false',
      'contributions: []',
      '',
    ].join('\n')
  );
  fs.mkdirSync(path.join(decoy, '.claude', 'workflow'), { recursive: true });
  fs.writeFileSync(path.join(decoy, '.claude', 'workflow', 'orchestrator.md'), '# decoy\n');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-evidence-capture',
    skill: 'test-verify',
  });
  // specRoot binds TAMDOMA_TEST_SPEC_ROOT for the child; CLAUDE_PROJECT_DIR/cwd are the decoy.
  const r = run(['test-verify', handoff], { specRoot: root, cwd: decoy, env: { CLAUDE_PROJECT_DIR: decoy } });
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  expect(r.stdout.includes('## Subroutine: verify/render-coverage'), `missing inserted-phase subroutine: ${sectionTitles(r.stdout).join(', ')}`).toBeTruthy();
  expect(!r.stdout.includes('verify/image-coverage'), 'default-route subroutine leaked into the fixture-final route').toBeTruthy();
});

test('unknown route exits non-zero naming the route', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['dev-build-astro', handoff, 'bogus-route']);
  expect(r.code !== 0, 'expected non-zero exit').toBeTruthy();
  expect(r.stderr.includes('bogus-route'), `stderr should name the route: ${r.stderr}`).toBeTruthy();
});

test('missing handoff file exits non-zero with the path', () => {
  const r = run(['dev-build-astro', '/.spec/does-not-exist.json']);
  expect(r.code !== 0, 'expected non-zero exit').toBeTruthy();
  expect(r.stderr.includes('does-not-exist.json'), `stderr should name the path: ${r.stderr}`).toBeTruthy();
});

test('batch subject identity preserves unavailable version and API revision without inventing values', () => {
  const subjects = [
    { name: 'astro', resolution: 'installed', links: ['https://docs.astro.build'], unavailable: ['version'] },
    { name: 'google-analytics ga4', resolution: 'planned', links: ['https://developers.google.com/analytics'], unavailable: ['api_revision'] },
  ];
  const handoff: string = writeHandoff({
    subject_identity: subjects,
    work: { items: [{ unit_id: 'p1', unit_type: 'page', path: '/a.md', spec_path: '/s.yaml', output_path: '/o.md' }] },
  });
  const result: RunResult = run(['dev-assemble-batch', handoff]);
  expect(result.code, result.stderr).toBe(0);
  const section: string = result.stdout.split('## Subject identity\n\n')[1].split('\n---')[0];
  expect(load(section)).toEqual(subjects);
});

test('batch mode emits parent kit, libraries, and only present unit types', () => {
  const handoff = writeHandoff({
    blueprint: 'nonexistent-blueprint',
    phase: 'nonexistent-phase',
    work: {
      items: [
        { unit_id: 'u1', unit_type: 'service-page', path: '/a.md', spec_path: '/s1.yaml', source_paths: [], output_path: '/o1.md' },
        { unit_id: 'u2', unit_type: 'service-page', path: '/b.md', spec_path: '/s2.yaml', source_paths: [], output_path: '/o2.md' },
        { unit_id: 'u3', unit_type: 'location-page', path: '/c.md', spec_path: '/s3.yaml', source_paths: [], output_path: '/o3.md' },
      ],
    },
  });
  const r = run(['write-batch', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const titles = sectionTitles(r.stdout);
  expect(titles[0] === '## Handoff', `first section is Handoff, got ${titles[0]}`).toBeTruthy();
  expect(titles.includes('## Quick reference'), 'missing parent Quick reference').toBeTruthy();
  expect(titles.includes('## Contracts'), 'missing parent Contracts').toBeTruthy();
  expect(titles.includes('## Library: libraries/writer-brief.md'), 'missing writer brief library').toBeTruthy();
  const subs = titles.filter((t) => t.startsWith('## Subroutine:'));
  expect(JSON.stringify(subs) === JSON.stringify(['## Subroutine: units/service-page', '## Subroutine: units/location-page'])).toBeTruthy();
});

test('batch handoff without work.items halts naming the code', () => {
  const handoff = writeHandoff({ objective: 'test' });
  const r = run(['write-batch', handoff]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('batch-missing-work-items'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
});

test('batch repair unit with cross-owner kind halts naming the owner', () => {
  const handoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'r1', unit_type: 'page', spec_path: '/s2.yaml', path: '/b.md', output_path: '/o2.md', repair: { kind: 'component', items: ['Header'] } },
      ],
    },
  });
  const r = run(['dev-extract-batch', handoff]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('cross-owner-write'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('kind component is owned by dev-build-astro/apply-change, not dev-extract-batch'), `stderr should name both owners: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('r1'), `stderr should name the unit id: ${r.stderr}`).toBeTruthy();
});

test('batch repair unit with owned kind builds', () => {
  const handoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'r1', unit_type: 'page', spec_path: '/s2.yaml', path: '/b.md', context_paths: ['/c.md'], output_path: '/o2.md', repair: { kind: 'missing_fields', items: ['title'] } },
      ],
    },
  });
  const r = run(['dev-extract-batch', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  expect(sectionTitles(r.stdout).includes('## Subroutine: targeted/missing-fields'), `missing repair subroutine: ${sectionTitles(r.stdout).join(', ')}`).toBeTruthy();
});

test('apply-change handoff with cross-owner repair kind is refused', () => {
  const handoff = writeHandoff({
    objective: 'test',
    inputs: { repair: { kind: 'missing_fields', path: 'src/data/x.json', identifier: 'x', missing_behavior: 'title', facts: [] } },
  });
  const r = run(['dev-build-astro', handoff, 'apply-change']);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('cross-owner-write'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('kind missing_fields is owned by dev-extract-batch, not dev-build-astro/apply-change'), `stderr should name both owners: ${r.stderr}`).toBeTruthy();
});

test('apply-change handoff with unknown repair kind is refused', () => {
  const handoff = writeHandoff({
    objective: 'test',
    inputs: { repair: { kind: 'not_a_kind', path: 'x' } },
  });
  const r = run(['dev-build-astro', handoff, 'apply-change']);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('cross-owner-write'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('not_a_kind'), `stderr should name the kind: ${r.stderr}`).toBeTruthy();
});

test('apply-change handoff with owned repair kind builds', () => {
  const handoff = writeHandoff({
    objective: 'test',
    inputs: { repair: { kind: 'component', path: 'src/components/Header.astro', identifier: 'Header', missing_behavior: 'nav markers', facts: ['data-nav-panel-type'] } },
  });
  const r = run(['dev-build-astro', handoff, 'apply-change']);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  expect(sectionTitles(r.stdout).includes('## Subroutine: targeted/apply-change'), 'missing targeted subroutine').toBeTruthy();
});

const runBlueprintStdout = (phase: string, skill: string = 'dev-build-astro'): string => {
  const root = mkSpecRoot(`route-${phase}`);
  writeBlueprintState(root, 'website/local-business-website');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'website/local-business-website',
    phase,
    skill,
  });
  const r = run([skill, handoff], { specRoot: root });
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  return r.stdout;
};

const runBlueprintRoute = (phase: string, skill: string = 'dev-build-astro'): string[] =>
  sectionTitles(runBlueprintStdout(phase, skill))
    .filter((t) => t.startsWith('## Subroutine: '))
    .map((t) => t.slice('## Subroutine: '.length));

test('dev-build-astro data-extraction-prep route emits its locked subroutine list', () => {
  const subs = runBlueprintRoute('development-data-extraction-prep');
  const expected = [
    'phases/environment-check',
    'phases/setup',
    'phases/tailwind-setup',
    'phases/font-setup',
    'phases/content-collections',
    'phases/site-media-map',
    'prep/shared-data-prepass',
    'prep/compute-content-batch-assignments',
    'prep/derive-page-data',
  ];
  expect(JSON.stringify(subs) === JSON.stringify(expected), `data-extraction-prep subs mismatch:\n  got ${subs.join(', ')}`).toBeTruthy();
  expect(!subs.includes('phases/mockup-analysis'), 'mockup-analysis leaked into data-extraction-prep').toBeTruthy();
});

// verify-reviews-repairs criterion 1: the phase reviews_route resolves the
// review lane for a write-review-copy handoff naming content-verify with no
// route key.
test('write-review-copy naming content-verify resolves lanes/satellite through reviews_route', () => {
  const root = mkSpecRoot('review-verify');
  writeBlueprintState(root, 'seo/satellite-network-v2');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'seo/satellite-network-v2',
    phase: 'content-verify',
    skill: 'write-review-copy',
  });
  const r = run(['write-review-copy', handoff], { specRoot: root });
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const titles = sectionTitles(r.stdout);
  expect(titles.includes('## Subroutine: lanes/satellite'), `missing satellite lane subroutine: ${titles.join(', ')}`).toBeTruthy();
  expect(!titles.includes('## Subroutine: lanes/website'), `default lane leaked into the reviews_route resolution: ${titles.join(', ')}`).toBeTruthy();
});
