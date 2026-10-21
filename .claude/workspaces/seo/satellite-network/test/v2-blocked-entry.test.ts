/**
 * v2-blocked-entry.test.ts (body-binding-floor criterion 5)
 *
 * A blueprint-mode dispatch for network-build that is finalized with outcome
 * 'blocked' — what skill-completion writes for a halted run — is a finished
 * record: a following `enter-blueprint.ts satellite-network-v2
 * --bind network_id=<id> --at review-prep` is not refused for it, while the
 * same record left unfinished is refused. enter-blueprint.ts runs as the real
 * CLI; dispatch records are seeded in the v2-close-order shape.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { dump as dumpYaml } from 'js-yaml';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { normalizeRepoRelative, rootSpecDir, setTestSpecRoot } from '../../../../hooks/infrastructure/paths';
import { finalizeDispatch, resetState } from '../../../../hooks/infrastructure/hook-state';
import { parseHandoffFile } from '../../../../hooks/infrastructure/handoff';
import { writeActiveWorkspaceState } from '../../../../hooks/tests/harness/state-fixtures';
import { satelliteConfigFixture } from '../../../../hooks/tests/harness/satellite-config-fixture';
import type { SkillDispatch } from '../../../../hooks/infrastructure/hook-state-core';
// Loaded lazily inside the test so the module-level state binds after the
// spec-root override is in place.
const { completeDispatchResult } = require('../../../../hooks/posttool/skill-completion') as typeof import('../../../../hooks/posttool/skill-completion');

const REPO = join(import.meta.dir, '..', '..', '..', '..', '..');
const ENTER_BLUEPRINT = join(REPO, '.claude', 'workflow', 'scripts', 'enter-blueprint.ts');
const RUN_SITES = join(REPO, '.claude', 'skills', 'dev-render-satellite', 'scripts', 'run-sites.ts');
const BLUEPRINT = 'satellite-network-v2';
const NETWORK_ID = 'v2blocked-2026-q4';

let specRoot = '';
let originalCwd = '';
let restoreSpecRoot: (() => void) | undefined;

function spec(): string {
  return rootSpecDir();
}

function wsOrchestratorDir(): string {
  return join(spec(), 'workspaces', 'seo', 'orchestrator');
}

function hookStatePath(): string {
  return join(wsOrchestratorDir(), '.hook-state.json');
}

function handoffDir(): string {
  return join(wsOrchestratorDir(), 'handoffs');
}

function relSpec(abs: string): string {
  return '/' + normalizeRepoRelative(abs);
}

interface CliResult {
  code: number;
  stdout: string;
  stderr: string;
}

function runCli(script: string, args: string[]): CliResult {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: REPO,
    encoding: 'utf8',
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: REPO,
      TAMDOMA_TEST_SPEC_ROOT: specRoot,
      TAMDOMA_STATE_PATH: ''
    }
  });
  return {
    code: result.status ?? -1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? ''
  };
}

function enterAtReviewPrep(): CliResult {
  return runCli(ENTER_BLUEPRINT, [BLUEPRINT, '--bind', 'network_id=' + NETWORK_ID, '--at', 'review-prep']);
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2), 'utf8');
}

function readHookStateFile(): { skill_dispatches?: Record<string, Record<string, unknown>> } {
  if (!existsSync(hookStatePath())) return {};
  return JSON.parse(readFileSync(hookStatePath(), 'utf8')) as { skill_dispatches?: Record<string, Record<string, unknown>> };
}

function writeHookStateFile(state: { skill_dispatches: Record<string, unknown> }): void {
  writeFileSync(hookStatePath(), JSON.stringify(state, null, 2), 'utf8');
}

// Seeds one admitted, unfinished dispatch record for the network-build phase:
// the handoff file on disk plus a skill_dispatches entry with no
// completed_at, the shape pretool leaves and enterBlueprintChecked judges.
function seedNetworkBuildRecord(): { windowKey: string; handoffRel: string } {
  const id = 'network-build-r1';
  const handoffAbs = join(handoffDir(), id + '.json');
  writeJson(handoffAbs, {
    id,
    skill: 'dev-render-satellite',
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: 'network-build',
    inputs: { network_id: NETWORK_ID },
    outputs: { log_path: '.spec/testing/logs/dev-render-satellite/' + id + '.md' },
    user_confirmation: { proceed: true }
  });
  const rel = normalizeRepoRelative(handoffAbs);
  const state = readHookStateFile();
  const records = state.skill_dispatches ?? {};
  records[rel] = {
    session_id: 'v2-blocked-entry',
    tool_use_id: 'tu-' + id,
    skill: 'dev-render-satellite',
    handoff_path: relSpec(handoffAbs),
    log_path: '.spec/testing/logs/dev-render-satellite/' + id + '.md',
    window_key: rel,
    opened_at: Date.now()
  };
  writeHookStateFile({ skill_dispatches: records });
  return { windowKey: rel, handoffRel: relSpec(handoffAbs) };
}

beforeAll(() => {
  specRoot = mkdtempSync(join(tmpdir(), 'v2-blocked-entry-spec-'));
  restoreSpecRoot = setTestSpecRoot(specRoot);
  originalCwd = process.cwd();
  process.chdir(REPO);
  writeActiveWorkspaceState(join(spec(), 'orchestrator', 'state.md'), 'seo');
  mkdirSync(wsOrchestratorDir(), { recursive: true });
  mkdirSync(handoffDir(), { recursive: true });
  writeFileSync(join(spec(), 'orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: false\n', 'utf8');
});

afterAll(() => {
  process.chdir(originalCwd);
  restoreSpecRoot?.();
  rmSync(specRoot, { recursive: true, force: true });
});

// A minimal bound-then-edited network for the real run-sites CLI: one site
// with a manifest page whose bound hash no longer matches its session body.
// Everything renderSites needs ahead of the binding halt: a valid config,
// a ledger, and the stale 04-content row.
function seedStaleNetwork(projectRoot: string): void {
  const controlRoot = join(spec(), 'workspaces', 'seo', 'satellite-network', NETWORK_ID);
  const contentDir = join(projectRoot, 'seo', 'satellite-network', NETWORK_ID, 'site-1', '04-content');
  const config = satelliteConfigFixture({ network_id: NETWORK_ID });
  config.sites = config.sites.length > 0 ? [config.sites[0]] : config.sites;
  config.sites[0].site_id = 'site-1';
  writeJson(join(controlRoot, 'satellite-network-config.json'), config);
  writeJson(join(controlRoot, 'ledger.json'), {
    _schema_version: '0.4.0',
    network_id: NETWORK_ID,
    current_state: 'gate',
    sites: [{ site_id: 'site-1', current_state: 'open' }],
    phase_log: []
  });
  const bound = '0'.repeat(64);
  writeJson(join(contentDir, 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: 'site-1',
    placed_dilutor_urls: [],
    pages: [
      {
        slug: 'home',
        kind: 'home',
        generation: { source: 'session', session_id: 's1', tool_use_id: 'tu-1', body_sha256: bound },
        links: [],
        anchor_judgments_body_sha256: bound,
        anchor_judgments: []
      }
    ]
  });
  writeJson(join(contentDir, 'evidence', 'home.json'), {
    _schema_version: '1.0.0',
    slug: 'home',
    generation: { source: 'session', session_id: 's1', tool_use_id: 'tu-1', body_sha256: bound }
  });
  const bodiesDir = join(contentDir, 'bodies');
  mkdirSync(bodiesDir, { recursive: true });
  writeFileSync(join(bodiesDir, 'home.body.md'), 'Edited after the review binding.\n', 'utf8');
}

// Runs the real network-build CLI inside the temp project root: the stale
// body halts before any render write and prints the HALT line the dispatch
// completer receives as terminal evidence.
function runNetworkBuildCli(projectRoot: string): CliResult {
  const result = spawnSync(process.execPath, [RUN_SITES, '--network', NETWORK_ID, '--sites', 'site-1'], {
    cwd: REPO,
    encoding: 'utf8',
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: projectRoot,
      TAMDOMA_TEST_SPEC_ROOT: specRoot,
      TAMDOMA_STATE_PATH: ''
    }
  });
  return {
    code: result.status ?? -1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? ''
  };
}

describe('blocked network-build dispatch stays re-enterable', () => {
  test('unfinished record refuses entry; blocked-finalized record enters at review-prep', () => {
    resetState();
    const seeded = seedNetworkBuildRecord();

    // The unfinished record is exactly what enterBlueprintChecked names.
    const refused = enterAtReviewPrep();
    expect(refused.code).toBe(1);
    expect(refused.stderr).toContain('refused');
    expect(refused.stderr).toContain('Unfinished blueprint-mode records');

    // skill-completion finalizes a halted run with outcome 'blocked'; the
    // record gains completed_at plus the outcome stamp.
    finalizeDispatch(seeded.windowKey, undefined, Date.now(), 'blocked');
    const record = readHookStateFile().skill_dispatches?.[seeded.windowKey];
    expect(record?.completed_at).toBeDefined();
    expect(record?.completion_outcome).toBe('blocked');

    const entered = enterAtReviewPrep();
    expect(entered.code).toBe(0);
    expect(entered.stdout).toContain('entered ' + BLUEPRINT + ' at review-prep');
  });

  test('a network-build refused by the binding check ends its dispatch blocked and stays re-enterable', () => {
    const projectRoot = mkdtempSync(join(tmpdir(), 'v2-blocked-entry-artifacts-'));
    try {
      seedStaleNetwork(projectRoot);
      resetState();
      const seeded = seedNetworkBuildRecord();

      const build = runNetworkBuildCli(projectRoot);
      expect(build.code).toBe(1);
      expect(build.stderr).toContain('HALT SATELLITE_BODY_BINDING_STALE:');
      expect(build.stderr).toContain('page=home');

      // The execution log the halted run leaves: a FAILED result with the
      // halt line recorded, the shape log-facts parses for a refused build.
      // Without it the completer exits through the unrelated NO_LOG class.
      const logAbs = join(spec(), 'testing', 'logs', 'dev-render-satellite', 'network-build-r1.md');
      mkdirSync(dirname(logAbs), { recursive: true });
      writeFileSync(
        logAbs,
        '---\nskill: dev-render-satellite\nresult: FAILED\ncoverage: complete\n---\n' +
          'network-build halted: ' + build.stderr.trim() + '\n',
        'utf8'
      );

      // The real completer evaluates the halted run's terminal evidence and
      // finalizes the same record the CLI's dispatch carried.
      const dispatch = (readHookStateFile().skill_dispatches ?? {})[seeded.windowKey] as unknown as SkillDispatch;
      const handoff = parseHandoffFile(seeded.handoffRel)?.handoff ?? null;
      const result = completeDispatchResult(dispatch, {
        skillName: 'dev-render-satellite',
        argsPath: seeded.handoffRel,
        handoff,
        terminalEvidence: build.stderr
      });
      expect(result).not.toBe(null);
      expect(result!.outcome).toBe('blocked');
      // Blocking must come from the failed logged execution, not the
      // missing-log (killed-run) class.
      expect(result!.outcome === 'blocked' ? result!.code : null).toBe('LOG_RESULT_FAILED');

      const record = readHookStateFile().skill_dispatches?.[seeded.windowKey];
      expect(record?.completed_at).toBeDefined();
      expect(record?.completion_outcome).toBe('blocked');
      expect(record?.failure_evidence).toContain('FAILED result in log');

      const entered = enterAtReviewPrep();
      expect(entered.code).toBe(0);
      expect(entered.stdout).toContain('entered ' + BLUEPRINT + ' at review-prep');
    } finally {
      rmSync(projectRoot, { recursive: true, force: true });
    }
  });
});
