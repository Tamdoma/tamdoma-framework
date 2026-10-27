import { describe, expect, test, beforeAll, afterAll } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { load as loadYaml } from 'js-yaml';

const REPO = path.join(import.meta.dir, '..', '..', '..', '..', '..');
const CHAIN_SITE_PACKAGES = path.join(REPO, '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages');
const AUDITED_SITES = ['site-1', 'site-2'];
const NETWORK_ID = 'chain-network';
const NET_REL = path.posix.join('seo', NETWORK_ID);
const DESIGN_PHASE = 'network-homepage-design';
const DESIGN_PHASE_INDEX = 9;

// The checked design-phase close on the real blueprint (review-B F2): the two
// audited site packages are staged as the real artifacts, a parallelizable
// manifest names each package manifest as its unit path and the worker logs
// declare every committed package file as an output, then the real
// advance-phase.ts --manifest must report network-homepage-design ->
// network-build and seat the workspace state there.

const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'chain-design-close-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
const ADVANCE_CLI = path.join(REPO, '.claude/workflow/scripts/advance-phase.ts');
const { evaluateAttempt } = require('../../../../skills/_shared/scripts/unit-outcomes');
const { resetWorkspaceCache, setTestSpecRoot } = require('../../../../hooks/infrastructure/paths');
const { resetRepoRootCache, setRepoRootOverride } = require('../../../../skills/_shared/libraries/repo-paths');
const { mutateHookStateStrict, invalidateCache, resetState } = require('../../../../hooks/infrastructure/hook-state');
const { rootSpecPath } = require('../../../../hooks/infrastructure/paths');
const { getStateMdPath } = require('../../../../hooks/infrastructure/hook-state-core');

const listPackageFiles = (pkgDir: string, base = ''): string[] =>
  fs.readdirSync(path.join(pkgDir, base), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? listPackageFiles(pkgDir, path.posix.join(base, entry.name))
      : [path.posix.join(base, entry.name)]);

const writeFile = (rel: string, content: string): void => {
  const abs = path.join(TEST_SPEC_ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};

const writeRepoFile = (rel: string, content: string): void => {
  const abs = path.join(TEMP_ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};

let previousCwd = '';

beforeAll(() => {
  previousCwd = process.cwd();
  fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo', 'blueprints'), { recursive: true });
  fs.copyFileSync(
    path.join(REPO, '.claude/workspaces/seo/blueprints/satellite-network-v2.md'),
    path.join(TEMP_ROOT, '.claude/workspaces/seo/blueprints/satellite-network-v2.md')
  );
  const skillDir = path.join(TEMP_ROOT, '.claude/skills/design-satellite-homepage');
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'),
    '---\nname: design-satellite-homepage\ndescription: close fixture skill\nargument-kind: handoff\noutput-type: log\n---\n# t\n');
  fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo'), { recursive: true });
  fs.writeFileSync(path.join(TEMP_ROOT, '.claude/workspaces/seo/manifest.yaml'),
    'name: seo\nscope: named\ndefault_artifact_root: seo/\ndefault_planning_root: .spec/workspaces/seo/\n');
  process.chdir(TEMP_ROOT);
  resetRepoRootCache();
  setRepoRootOverride(TEMP_ROOT);
  resetWorkspaceCache();
  setTestSpecRoot(TEST_SPEC_ROOT);
  invalidateCache();

  // Root sentinel selects workspace seo so the real blueprint resolves;
  // workspace state is seated on network-homepage-design (phase index 9).
  const sentinelPath = rootSpecPath('orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(sentinelPath), { recursive: true });
  fs.writeFileSync(sentinelPath, '---\nmode: direct\nworkspace: seo\n---\n\n# Root State\n');
  resetWorkspaceCache();
  fs.mkdirSync(path.dirname(getStateMdPath()), { recursive: true });
  fs.writeFileSync(getStateMdPath(), [
    '---',
    'mode: blueprint',
    'blueprint: satellite-network-v2',
    'phase: ' + DESIGN_PHASE,
    'current_phase_index: ' + String(DESIGN_PHASE_INDEX),
    'phase_entered_at: ' + Date.now(),
    'blueprint_bindings:',
    '  network_id: ' + NETWORK_ID,
    'selected_extension_ids: []',
    '---',
    '',
    '# Fixture State',
    ''
  ].join('\n'));
  writeFile('config.md', '---\nmode: direct\nstarted: null\n---\n# Project Configuration\n');
  resetState();
});

afterAll(() => {
  process.chdir(previousCwd);
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
  resetRepoRootCache();
  resetWorkspaceCache();
});

test('the real --manifest close advances network-homepage-design to network-build on the audited packages', () => {
  const enteredAt = Date.now();
  // Stage the committed audited packages as the phase's real artifacts under
  // <net>/<site>/05-design-system/site-design/.
  const packageFiles = new Map<string, string[]>();
  for (const siteId of AUDITED_SITES) {
    const designRel = path.posix.join(NET_REL, siteId, '05-design-system', 'site-design');
    const files = listPackageFiles(path.join(CHAIN_SITE_PACKAGES, siteId));
    packageFiles.set(siteId, files);
    for (const file of files) {
      const dst = path.join(TEMP_ROOT, designRel, file);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(path.join(CHAIN_SITE_PACKAGES, siteId, file), dst);
    }
  }

  // Parallelizable manifest: one unit per audited site, manifest.json as the
  // unit path, spec_path a real emitted spec file.
  const manifestRel = path.posix.join(NET_REL, '00-network', 'homepage-design-manifest.yaml');
  const manifestYaml = [
    'blueprint: satellite-network-v2',
    'output_dir: /' + NET_REL,
    'units_per_batch: 1',
    'updated: ' + new Date(enteredAt).toISOString(),
    'units:',
    ...AUDITED_SITES.flatMap((siteId) => {
      writeRepoFile(path.posix.join(NET_REL, '00-network', 'homepage-design-specs', siteId + '.yaml'),
        'site_id: ' + siteId + '\n');
      return [
        '- unit_id: ' + siteId,
        '  unit_type: site',
        '  path: ' + siteId + '/05-design-system/site-design/manifest.json',
        '  spec_path: 00-network/homepage-design-specs/' + siteId + '.yaml',
        '  status: pending'
      ];
    })
  ].join('\n') + '\n';
  writeRepoFile(manifestRel, manifestYaml);

  // One design handoff + worker log per site; the log declares every
  // committed package file as an output so the outcome covers all of them.
  const handoffRefs = new Map<string, string>();
  for (const siteId of AUDITED_SITES) {
    const designRel = siteId + '/05-design-system/site-design';
    const logRel = 'testing/logs/design-' + siteId + '.md';
    const handoffRel = 'testing/handoffs/' + siteId + '.json';
    writeFile(handoffRel, JSON.stringify({
      $schema: 'handoff-v1',
      id: 'design-' + siteId,
      mode: 'blueprint',
      skill: 'design-satellite-homepage',
      blueprint: 'satellite-network-v2',
      phase: DESIGN_PHASE,
      inputs: { manifest_path: '/' + manifestRel },
      outputs: { log_path: '/.spec/' + logRel },
      work: { items: [{ unit_id: siteId }] }
    }, null, 2));
    handoffRefs.set(siteId, '/.spec/' + handoffRel);
    const outputs = packageFiles.get(siteId)!.map((file) => '/' + NET_REL + '/' + designRel + '/' + file);
    writeFile(logRel, [
      '---',
      'skill: design-satellite-homepage',
      'result: DONE',
      'coverage: complete',
      'units:',
      '  - unit_id: ' + siteId,
      '    result: done',
      '    outputs:',
      ...outputs.map((output) => '      - ' + output),
      '    findings: []',
      '---',
      '',
      '# log'
    ].join('\n'));
    evaluateAttempt(handoffRefs.get(siteId), '/.spec/' + logRel);
    mutateHookStateStrict((state: Record<string, unknown>) => {
      const dispatches = (state.skill_dispatches ?? {}) as Record<string, unknown>;
      dispatches['.spec/' + handoffRel] = {
        session_id: 's-design-' + siteId,
        tool_use_id: 'tu-design-' + siteId,
        skill: 'design-satellite-homepage',
        handoff_path: handoffRefs.get(siteId),
        log_path: '/.spec/' + logRel,
        window_key: '.spec/' + handoffRel,
        opened_at: enteredAt + 50,
        completed_at: enteredAt + 100
      };
      state.skill_dispatches = dispatches;
    });
  }

  const run = spawnSync('bun', [ADVANCE_CLI, '--from', DESIGN_PHASE, '--manifest', '/' + manifestRel], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT },
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 30000
  });
  if (run.status !== 0) {
    throw new Error('advance-phase refused: ' + run.stderr.trim() + ' | ' + run.stdout.trim());
  }
  expect(run.stdout.trim().split('\n').pop()).toContain(DESIGN_PHASE + ' -> network-build');

  const state = loadYaml(fs.readFileSync(getStateMdPath(), 'utf8').split(/^---$/m)[1]) as Record<string, unknown>;
  expect(state.phase).toBe('network-build');
  expect(state.current_phase_index).toBe(DESIGN_PHASE_INDEX + 1);
});
