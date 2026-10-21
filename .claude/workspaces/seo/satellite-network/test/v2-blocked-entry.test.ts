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
import { writeActiveWorkspaceState } from '../../../../hooks/tests/harness/state-fixtures';

const REPO = join(import.meta.dir, '..', '..', '..', '..', '..');
const ENTER_BLUEPRINT = join(REPO, '.claude', 'workflow', 'scripts', 'enter-blueprint.ts');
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
    opened_at: 1750000000000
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
});
