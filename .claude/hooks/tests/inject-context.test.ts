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

function copyInjector(copyRoot: string, paths: readonly string[]): string {
  for (const rel of [
    '.claude/skills/_shared',
    // context-build imports site-design.ts, whose module graph reaches
    // test-audit-satellite-network/scripts/contrast-core.
    '.claude/skills/test-audit-satellite-network/scripts',
    '.claude/hooks/infrastructure',
    '.claude/hooks/validation',
    '.claude/hooks/types',
    ...paths,
  ]) {
    fs.cpSync(path.join(repoRoot, rel), path.join(copyRoot, rel), { recursive: true });
  }
  fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(copyRoot, 'node_modules'), 'dir');
  return path.join(copyRoot, path.relative(repoRoot, script));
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

test('dev-build-astro default route prints exactly always + route-mapped libraries', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test', route: 'default' });
  const r = run(['dev-build-astro', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const libs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Library:')).sort();
  const expected = [
    '## Library: libraries/astro-syntax-quickref.md',
    '## Library: libraries/content-collections-guide.md',
    '## Library: libraries/content-separation-patterns.md',
    '## Library: libraries/csp-security-guide.md',
    '## Library: libraries/islands-patterns.md',
    '## Library: libraries/middleware-auth-patterns.md',
    '## Library: libraries/mockup-to-components-guide.md',
    '## Library: libraries/performance-checklist.md',
    '## Library: libraries/seo-structured-data.md',
    '## Library: libraries/schema-graph-rendering.md',
    '## Library: libraries/tailwind-integration.md',
    '## Library: libraries/testing-setup.md',
    '## Library: libraries/view-transitions-guide.md',
  ].sort();
  expect(JSON.stringify(libs) === JSON.stringify(expected), `library set mismatch:\n  got ${libs.join(', ')}`).toBeTruthy();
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

test('inserted extension checkpoint phase resolves its declared route', () => {
  const root = mkSpecRoot('fixture');
  writeBlueprintState(root, 'global/fixture-extension-proof', ['fixture-extension-proof']);
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-evidence-review',
    skill: 'test-verify',
  });
  const r = run(['test-verify', handoff], { specRoot: root });
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  expect(r.stdout.includes('## Subroutine: verify/invariant-adherence'), `missing inserted-phase subroutine: ${sectionTitles(r.stdout).join(', ')}`).toBeTruthy();
  expect(!r.stdout.includes('verify/render-coverage'), 'fixture-final/default subroutine leaked into the invariant-adherence route').toBeTruthy();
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

test('handoff route overrides the phase-declared route', () => {
  const root = mkSpecRoot('seo-override');
  writeBlueprintState(root, 'website/local-business-website');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'website/local-business-website',
    phase: 'seo-planning',
    skill: 'test-audit-technical-seo',
    route: 'crawl',
  });
  const r = run(['test-audit-technical-seo', handoff], { specRoot: root });
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const subs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Subroutine:'));
  expect(subs.includes('## Subroutine: phases/whole-skill-crawl'), `missing crawl subroutine: ${subs.join(', ')}`).toBeTruthy();
  expect(!subs.some((t) => t.includes('planning/')), `planning entries leaked into crawl route: ${subs.join(', ')}`).toBeTruthy();
});

test('r0-substrate-verify resolves the substrate-coverage route', () => {
  const root = mkSpecRoot('substrate');
  writeBlueprintState(root, 'strategy/journey-strategy-audit');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'strategy/journey-strategy-audit',
    phase: 'r0-substrate-verify',
    skill: 'test-verify',
  });
  const r = run(['test-verify', handoff], { specRoot: root });
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const titles = sectionTitles(r.stdout);
  expect(titles.includes('## Subroutine: verify/substrate-coverage'), 'missing substrate-coverage subroutine').toBeTruthy();
  expect(titles.includes('## Library: ../_shared/libraries/audience-concept-substrate/audience-concept-substrate.md'), 'missing substrate ontology library').toBeTruthy();
  expect(titles.includes('## Library: ../_shared/libraries/r0-intel-method/input-distillation.md'), 'missing input-distillation library').toBeTruthy();
  expect(!titles.includes('## Subroutine: verify/render-coverage'), 'default route leaked into substrate-coverage').toBeTruthy();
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

test('explicit route arg overrides blueprint resolution', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['dev-build-astro', handoff, 'apply-change']);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  expect(sectionTitles(r.stdout).includes('## Subroutine: targeted/apply-change'), 'missing targeted subroutine').toBeTruthy();
});

test('unknown route exits non-zero naming the route', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, objective: 'test' });
  const r = run(['dev-build-astro', handoff, 'bogus-route']);
  expect(r.code !== 0, 'expected non-zero exit').toBeTruthy();
  expect(r.stderr.includes('bogus-route'), `stderr should name the route: ${r.stderr}`).toBeTruthy();
});

test('unknown blueprint phase exits non-zero naming the phase and blueprint', () => {
  const root = mkSpecRoot('unknown-phase');
  writeBlueprintState(root, 'website/local-business-website');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'website/local-business-website',
    phase: 'nonexistent-phase',
    skill: 'arch-create-ia',
  });
  const r = run(['arch-create-ia', handoff], { specRoot: root });
  expect(r.code !== 0, 'expected non-zero exit').toBeTruthy();
  expect(r.stderr.includes('nonexistent-phase'), `stderr should name the phase: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('local-business-website'), `stderr should name the blueprint: ${r.stderr}`).toBeTruthy();
});

test('missing handoff file exits non-zero with the path', () => {
  const r = run(['dev-build-astro', '/.spec/does-not-exist.json']);
  expect(r.code !== 0, 'expected non-zero exit').toBeTruthy();
  expect(r.stderr.includes('does-not-exist.json'), `stderr should name the path: ${r.stderr}`).toBeTruthy();
});

test('malformed handoff file exits non-zero naming the path', () => {
  const file = path.join(specRoot, `malformed-${Math.random().toString(36).slice(2)}.json`);
  fs.writeFileSync(file, '{ not valid json');
  const r = run(['dev-build-astro', file]);
  expect(r.code !== 0, 'expected non-zero exit').toBeTruthy();
  expect(r.stderr.includes(file), `stderr should name the path: ${r.stderr}`).toBeTruthy();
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

test('dev batch workers carry the parent contracts section only when kit.contracts is declared', () => {
  const contractsText = fs
    .readFileSync(path.join(repoRoot, '.claude/skills/dev-build-astro/kit/contracts.md'), 'utf8')
    .trim();
  const makeHandoff = (): string =>
    writeHandoff({
      work: {
        items: [
          { unit_id: 'u1', unit_type: 'page', spec_path: '/s.yaml', context_paths: '/c.md', path: '/p.md', output_path: '/o.md' },
        ],
      },
    });
  for (const worker of ['dev-extract-batch', 'dev-assemble-batch']) {
    const r = run([worker, makeHandoff()]);
    expect(r.code === 0, `${worker} expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
    expect(
      r.stdout.includes(`## Contracts\n\n${contractsText}`),
      `${worker} render missing the kit contracts text`,
    ).toBeTruthy();
  }
  const parentSkill: string = '.claude/skills/dev-build-astro';
  const parentMd: string = path.join(repoRoot, parentSkill, 'SKILL.md');
  const original: string = fs.readFileSync(parentMd, 'utf8');
  const copyRoot: string = mkSpecRoot('contracts');
  try {
    const copyScript: string = copyInjector(copyRoot, [
      '.claude/skills/_principles',
      '.claude/skills/dev-extract-batch',
      '.claude/skills/dev-assemble-batch',
      ...['SKILL.md', 'kit', 'libraries', 'subroutines'].map((name: string): string => path.join(parentSkill, name)),
    ]);
    const patched: string = original.replace('  contracts: kit/contracts.md\n', '');
    expect(patched !== original, 'test setup: contracts line not found in parent kit block').toBeTruthy();
    fs.writeFileSync(path.join(copyRoot, parentSkill, 'SKILL.md'), patched);
    for (const worker of ['dev-extract-batch', 'dev-assemble-batch']) {
      const r: RunResult = run([worker, makeHandoff()], { script: copyScript });
      expect(r.code === 0, `${worker} without contracts key expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
      expect(!r.stdout.includes('## Contracts'), `${worker} rendered Contracts with the key removed`).toBeTruthy();
    }
    expect(fs.readFileSync(parentMd, 'utf8') === original, 'negative renders changed the shared parent skill').toBe(true);
  } finally {
    fs.rmSync(copyRoot, { recursive: true, force: true });
  }
});

test('batch mode emits repair subroutine for repair.kind present', () => {
  const handoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'u1', unit_type: 'core-about', path: '/a.md', spec_path: '/s1.yaml', source_paths: [], output_path: '/o1.md' },
        { unit_id: 'r1', unit_type: 'service-page', path: '/b.md', spec_path: '/s2.yaml', source_paths: [], output_path: '/o2.md', repair: { kind: 'missing_sections', items: ['geo-areas'] } },
      ],
    },
  });
  const r = run(['write-batch', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const subs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Subroutine:'));
  expect(subs.includes('## Subroutine: targeted/missing-sections'), `missing repair subroutine: ${subs.join(', ')}`).toBeTruthy();
  expect(subs.includes('## Subroutine: units/core-about'), `missing unit subroutine: ${subs.join(', ')}`).toBeTruthy();
});

test('batch mode emits the custom-page subroutine for a custom-page work item', () => {
  const handoff = writeHandoff({
    blueprint: 'nonexistent-blueprint',
    phase: 'nonexistent-phase',
    work: {
      items: [
        { unit_id: 'services', unit_type: 'custom-page', path: '/o/custom-pages/services.md', spec_path: '/s1.yaml', source_paths: [], output_path: '/o/custom-pages/services.md' },
      ],
    },
  });
  const r = run(['write-batch', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const subs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Subroutine:'));
  expect(subs.includes('## Subroutine: units/custom-page'), `missing custom-page subroutine: ${subs.join(', ')}`).toBeTruthy();
});

test('batch handoff without work.items halts naming the code', () => {
  const handoff = writeHandoff({ objective: 'test' });
  const r = run(['write-batch', handoff]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('batch-missing-work-items'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
});

test('batch unit with unmapped unit_type halts naming code and unit id', () => {
  const handoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'u1', unit_type: 'not-a-real-type', spec_path: '/s1.yaml', path: '/a.md', output_path: '/o1.md' },
      ],
    },
  });
  const r = run(['write-batch', handoff]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('batch-unmapped-unit-type'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('u1'), `stderr should name the unit id: ${r.stderr}`).toBeTruthy();
});

test('batch repair unit with unmapped kind halts naming code and unit id', () => {
  const handoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'r1', unit_type: 'service-page', spec_path: '/s2.yaml', path: '/b.md', output_path: '/o2.md', repair: { kind: 'not_a_kind', items: [] } },
      ],
    },
  });
  const r = run(['write-batch', handoff]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('batch-unmapped-repair-kind'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('r1'), `stderr should name the unit id: ${r.stderr}`).toBeTruthy();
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

test('batch unit missing a per-mode reads key halts naming code, unit, mode, key', () => {
  const handoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'u1', unit_type: 'service-page', path: '/a.md', output_path: '/o1.md' },
      ],
    },
  });
  const r = run(['write-batch', handoff]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('batch-missing-read'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('u1'), `stderr should name the unit id: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('mode create'), `stderr should name the mode: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('spec_path'), `stderr should name the key: ${r.stderr}`).toBeTruthy();
});

test('batch mode derivation order is repair then review_only then create', () => {
  const mk = (items: Record<string, unknown>[]): string =>
    writeHandoff({ work: { items } });

  const repairFirst = run(['write-batch', mk([
    { unit_id: 'm1', unit_type: 'service-page', spec_path: '/s.yaml', review_only: true, repair: { kind: 'violations', items: ['x'] } },
  ])]);
  expect(repairFirst.code !== 0, `expected non-zero exit, got ${repairFirst.code}`).toBeTruthy();
  expect(repairFirst.stderr.includes('batch-missing-read'), `stderr should name the code: ${repairFirst.stderr}`).toBeTruthy();
  expect(repairFirst.stderr.includes('mode repair'), `repair wins over review_only: ${repairFirst.stderr}`).toBeTruthy();
  expect(!repairFirst.stderr.includes('mode review'), `review must not shadow repair: ${repairFirst.stderr}`).toBeTruthy();

  const reviewSecond = run(['write-batch', mk([
    { unit_id: 'm2', unit_type: 'service-page', spec_path: '/s.yaml', review_only: true },
  ])]);
  expect(reviewSecond.code !== 0, `expected non-zero exit, got ${reviewSecond.code}`).toBeTruthy();
  expect(reviewSecond.stderr.includes('mode review'), `review_only wins over create: ${reviewSecond.stderr}`).toBeTruthy();
  expect(!reviewSecond.stderr.includes('mode create'), `create must not shadow review: ${reviewSecond.stderr}`).toBeTruthy();

  const createLast = run(['write-batch', mk([
    { unit_id: 'm3', unit_type: 'service-page', path: '/a.md' },
  ])]);
  expect(createLast.code !== 0, `expected non-zero exit, got ${createLast.code}`).toBeTruthy();
  expect(createLast.stderr.includes('mode create'), `plain unit derives create: ${createLast.stderr}`).toBeTruthy();
});

test('batch mode injects parent docs declarations only when parent declares docs', () => {
  const docsHandoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'p1', unit_type: 'page', path: '/a.md', spec_path: '/s1.yaml', output_path: '/o1.md' },
      ],
    },
  });
  const r = run(['dev-assemble-batch', docsHandoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const titles = sectionTitles(r.stdout);
  expect(titles.includes('## Docs declarations'), `missing Docs declarations: ${titles.join(', ')}`).toBeTruthy();
  for (const lib of ['astro', 'svelte', 'tailwindcss', '@astrojs/sitemap']) {
    expect(r.stdout.includes(`library: ${lib}`), `missing docs entry for ${lib}`).toBeTruthy();
  }
  const docsIdx = titles.indexOf('## Docs declarations');
  const firstSub = titles.findIndex((t) => t.startsWith('## Subroutine:'));
  const lastLib = titles.map((t, i) => (t.startsWith('## Library:') ? i : -1)).filter((i) => i >= 0).pop() ?? -1;
  expect(docsIdx > lastLib, 'Docs declarations should come after library sections').toBeTruthy();
  expect(firstSub === -1 || docsIdx < firstSub, 'Docs declarations should come before subroutine sections').toBeTruthy();

  const plainHandoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'u1', unit_type: 'service-page', path: '/a.md', spec_path: '/s1.yaml', source_paths: [], output_path: '/o1.md' },
      ],
    },
  });
  const r2 = run(['write-batch', plainHandoff]);
  expect(r2.code === 0, `expected exit 0, got ${r2.code}: ${r2.stderr}`).toBeTruthy();
  expect(!sectionTitles(r2.stdout).includes('## Docs declarations'), 'unexpected Docs declarations for parent without docs:').toBeTruthy();
});

test('batch handoff subject_identity renders after Docs declarations; absent field renders nothing', () => {
  const handoff = writeHandoff({
    subject_identity: [
      {
        name: 'astro',
        resolution: 'installed',
        version: '5.3.0',
        links: ['https://docs.astro.build'],
        unavailable: [],
      },
      {
        name: 'acme/widgets',
        resolution: 'planned',
        api_revision: '2024-11-01',
        links: ['https://acme.example/widgets'],
        unavailable: ['rate_limits'],
      },
    ],
    work: {
      items: [
        { unit_id: 'p1', unit_type: 'page', path: '/a.md', spec_path: '/s1.yaml', output_path: '/o1.md' },
      ],
    },
  });
  const r = run(['dev-assemble-batch', handoff]);
  expect(r.code === 0, 'expected exit 0, got ' + r.code + ': ' + r.stderr).toBeTruthy();
  const titles = sectionTitles(r.stdout);
  const siIdx = titles.indexOf('## Subject identity');
  expect(siIdx > -1, 'missing Subject identity section: ' + titles.join(', ')).toBeTruthy();
  const docsIdx = titles.indexOf('## Docs declarations');
  expect(docsIdx > -1 && siIdx > docsIdx, 'Subject identity should render after Docs declarations').toBeTruthy();
  expect(r.stdout.includes('- name: astro'), 'missing name render').toBeTruthy();
  expect(r.stdout.includes('resolution: installed'), 'missing resolution render').toBeTruthy();
  expect(r.stdout.includes('version: 5.3.0'), 'missing version render').toBeTruthy();
  expect(r.stdout.includes('api_revision: 2024-11-01'), 'missing api_revision render').toBeTruthy();
  expect(r.stdout.includes('https://docs.astro.build'), 'missing links render').toBeTruthy();
  expect(r.stdout.includes('rate_limits'), 'missing unavailable render').toBeTruthy();

  const plainHandoff = writeHandoff({
    work: {
      items: [
        { unit_id: 'u1', unit_type: 'page', path: '/a.md', spec_path: '/s1.yaml', output_path: '/o1.md' },
      ],
    },
  });
  const r2 = run(['dev-assemble-batch', plainHandoff]);
  expect(r2.code === 0, 'expected exit 0, got ' + r2.code + ': ' + r2.stderr).toBeTruthy();
  expect(!sectionTitles(r2.stdout).includes('## Subject identity'), 'Subject identity rendered for absent field').toBeTruthy();

  const wrongShape = writeHandoff({
    subject_identity: 'not-an-array',
    work: {
      items: [
        { unit_id: 'u2', unit_type: 'page', path: '/a.md', spec_path: '/s1.yaml', output_path: '/o1.md' },
      ],
    },
  });
  const r3 = run(['dev-assemble-batch', wrongShape]);
  expect(r3.code === 0, 'expected exit 0, got ' + r3.code + ': ' + r3.stderr).toBeTruthy();
  expect(!sectionTitles(r3.stdout).includes('## Subject identity'), 'Subject identity rendered for non-array field').toBeTruthy();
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

test('batch mode missing mapped file exits non-zero', () => {
  const handoff = writeHandoff({
    work: { items: [{ unit_id: 'r1', path: '/a.md', output_path: '/o.md', repair: { kind: 'violations', items: ['x'] } }] },
  });
  // The injector anchors .claude resolution at the script's own tree
  // (import.meta.dir), so simulating a missing subroutine file needs a
  // private copy — renaming the live file races parallel siblings.
  const copyRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'inject-context-copy-'));
  const copyScript: string = copyInjector(copyRoot, ['.claude/skills/write-batch', '.claude/skills/write-content']);
  const violations = path.join(copyRoot, '.claude', 'skills', 'write-content', 'subroutines', 'targeted', 'violations.md');
  const moved = violations + '.test-moved';
  fs.renameSync(violations, moved);
  try {
    const r = run(['write-batch', handoff], { script: copyScript });
    expect(r.code !== 0, 'expected non-zero exit for missing mapped file').toBeTruthy();
    expect(r.stderr.includes('targeted/violations'), `stderr should name the missing file: ${r.stderr}`).toBeTruthy();
  } finally {
    fs.renameSync(moved, violations);
    fs.rmSync(copyRoot, { recursive: true, force: true });
  }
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

// Maps each emitted '## Subroutine: <name>' to its full body text. Chunks whose
// first line is not a '## ' title are frontmatter continuations and rejoin the
// preceding section.
const subroutineBodies = (stdout: string): Map<string, string> => {
  const bodies = new Map<string, string>();
  for (const chunk of stdout.split(/\n---\n+/)) {
    const title = chunk.split('\n')[0].trim();
    if (title.startsWith('## ')) {
      if (title.startsWith('## Subroutine: ')) {
        bodies.set(title.slice('## Subroutine: '.length), chunk);
      }
    } else {
      const last = [...bodies.keys()].pop();
      if (last !== undefined) bodies.set(last, `${bodies.get(last)!}\n---\n${chunk}`);
    }
  }
  return bodies;
};

const runBlueprintRouteSections = (phase: string, skill: string = 'dev-build-astro'): Map<string, string> =>
  subroutineBodies(runBlueprintStdout(phase, skill));

const expectTokens = (body: string, name: string, tokens: string[]): void => {
  for (const token of tokens) {
    expect(body.includes(token), `${name} missing contract token '${token}'`).toBeTruthy();
  }
};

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

test('dev-build-astro offer-data-extraction-prep route emits its locked subroutine list', () => {
  const root = mkSpecRoot('route-offer-data-extraction-prep');
  writeBlueprintState(root, 'website/local-business-website');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'website/local-business-website',
    phase: 'development-data-extraction-prep',
    skill: 'dev-build-astro',
    route: 'offer-data-extraction-prep',
  });
  const r = run(['dev-build-astro', handoff], { specRoot: root });
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const subs = sectionTitles(r.stdout)
    .filter((t) => t.startsWith('## Subroutine: '))
    .map((t) => t.slice('## Subroutine: '.length));
  const expected = [
    'phases/environment-check',
    'phases/setup',
    'phases/tailwind-setup',
    'phases/font-setup',
    'phases/content-collections',
    'phases/site-media-map',
    'prep/offer-reservation',
    'prep/shared-data-prepass',
    'prep/compute-content-batch-assignments',
  ];
  expect(JSON.stringify(subs) === JSON.stringify(expected), `offer-data-extraction-prep subs mismatch:\n  got ${subs.join(', ')}`).toBeTruthy();
});

test('dev-build-astro component-build route emits its locked subroutine list', () => {
  const subs = runBlueprintRoute('development-component-build');
  const expected = [
    'phases/component-library-analysis',
    'phases/content-rendering-helpers',
    'phases/component-build',
    'phases/islands',
    'phases/fidelity-gate',
  ];
  expect(JSON.stringify(subs) === JSON.stringify(expected), `component-build subs mismatch:\n  got ${subs.join(', ')}`).toBeTruthy();
  expect(!subs.includes('phases/mockup-analysis'), 'mockup-analysis leaked into component-build').toBeTruthy();
});

test('dev-build-astro data-extraction-finalize route emits its locked subroutine list', () => {
  const subs = runBlueprintRoute('development-data-extraction-finalize');
  const expected = [
    'finalize/completion-check',
    'phases/media-asset-integration',
    'phases/site-media-publish',
    'phases/image-prop-wiring',
    'phases/team-data-integration',
    'finalize/coverage',
  ];
  expect(JSON.stringify(subs) === JSON.stringify(expected), `data-extraction-finalize subs mismatch:\n  got ${subs.join(', ')}`).toBeTruthy();
  expect(!subs.includes('phases/mockup-analysis'), 'mockup-analysis leaked into data-extraction-finalize').toBeTruthy();
});

test('dev-build-astro page-assembly-prep route emits its locked subroutine list', () => {
  const subs = runBlueprintRoute('development-page-assembly-prep');
  const expected = [
    'phases/plugin-dependency-setup',
    'phases/layouts',
    'analytics/consent-lifecycle',
    'analytics/gtm',
    'analytics/ga4-direct',
    'analytics/apply-config',
    'prep/forms-provision',
    'phases/pre-page-gate',
    'prep/compute-batch-assignments',
  ];
  expect(JSON.stringify(subs) === JSON.stringify(expected), `page-assembly-prep subs mismatch:\n  got ${subs.join(', ')}`).toBeTruthy();
  expect(!subs.includes('phases/mockup-analysis'), 'mockup-analysis leaked into page-assembly-prep').toBeTruthy();
});

test('arch-create-analytics-config execute route emits its locked subroutine list', () => {
  const subs = runBlueprintRoute('analytics-apply-execute', 'arch-create-analytics-config');
  const expected = [
    'apply/execute-run',
  ];
  expect(JSON.stringify(subs) === JSON.stringify(expected), `execute subs mismatch:\n  got ${subs.join(', ')}`).toBeTruthy();
});

test('dev-build-astro page-assembly-finalize route emits its locked subroutine list', () => {
  const subs = runBlueprintRoute('development-page-assembly-finalize');
  const expected = [
    'finalize/page-assembly-finalize',
    'phases/build-verify',
    'phases/post-build-gate',
  ];
  expect(JSON.stringify(subs) === JSON.stringify(expected), `page-assembly-finalize subs mismatch:\n  got ${subs.join(', ')}`).toBeTruthy();
  expect(!subs.includes('phases/mockup-analysis'), 'mockup-analysis leaked into page-assembly-finalize').toBeTruthy();
});

test('dev-build-astro page-assembly-prep analytics sections carry their functional contract tokens', () => {
  const sections = runBlueprintRouteSections('development-page-assembly-prep');
  const offerGuard = ['offer_slug', 'not applicable'];
  const required: Record<string, string[]> = {
    'analytics/consent-lifecycle': [...offerGuard, 'analytics_config_path', 'privacy.consent'],
    'analytics/gtm': [...offerGuard, 'container.type', 'is not `gtm`'],
    'analytics/ga4-direct': [...offerGuard, 'container.type', 'is not `ga4-direct`'],
    'analytics/apply-config': [
      ...offerGuard,
      'integrations.gtm.container_public_id',
      'ga4.measurement_id',
      'MISSING_ANALYTICS_ID',
      '/.spec/shared/business/integrations/google-analytics.yaml',
    ],
  };
  for (const [name, tokens] of Object.entries(required)) {
    const body = sections.get(name);
    expect(body !== undefined, `missing emitted section for ${name}`).toBeTruthy();
    expectTokens(body!, name, tokens);
  }
  const applyConfig = sections.get('analytics/apply-config')!;
  expect(!applyConfig.includes('Invoke: analytics/'), 'apply-config still dispatches to provider subroutines').toBeTruthy();
});

test('dev-build-astro component-build section carries the analytics markup rule', () => {
  const sections = runBlueprintRouteSections('development-component-build');
  const body = sections.get('phases/component-build');
  expect(body !== undefined, 'missing emitted section for phases/component-build').toBeTruthy();
  expectTokens(body!, 'phases/component-build', [
    'analytics_config_path',
    'tracking.custom_events',
    'cta_click',
    'data-track-cta',
    'data-cta-location',
    'emit no tracking markup',
  ]);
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
