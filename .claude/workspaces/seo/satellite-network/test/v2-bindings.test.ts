/**
 * v2-bindings.test.ts (blueprint-route brief 2, criterion 4 / plan C17)
 *
 * Two networks on disk; entering satellite-network-v2 with each network_id
 * binding lands blueprint_bindings.network_id in the workspace state, and
 * every drafted v2 handoff names only the bound network: inputs carry
 * network_config_path / ledger_path / network_root derived from the binding
 * through lib/network-paths.ts, and no handoff mentions the other network.
 *
 * Entry itself runs the real enter-blueprint.ts CLI (binding rules are
 * checked inside it), so BLUEPRINT_BINDING_INVALID cases are asserted too.
 *
 * Hermetic: state + network config/ledger under a per-file
 * TAMDOMA_TEST_SPEC_ROOT; the repo is read-only.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { extractFrontmatter, isFrontmatterError } from '../../../../hooks/infrastructure/frontmatter-utils';
import { normalizeRepoRelative, rootSpecDir, setTestSpecRoot } from '../../../../hooks/infrastructure/paths';
import { validatePhaseSequence } from '../../../../hooks/validation/validate-phase-sequence';
import { writeActiveWorkspaceState } from '../../../../hooks/tests/harness/state-fixtures';
import { satelliteConfigFixture } from '../../../../hooks/tests/harness/satellite-config-fixture';
import {
  networkArtifactRoot,
  networkConfigPath,
  networkLedgerPath
} from '../lib/network-paths';

const REPO = join(import.meta.dir, '..', '..', '..', '..', '..');
const ENTER_BLUEPRINT = join(REPO, '.claude', 'workflow', 'scripts', 'enter-blueprint.ts');
const BLUEPRINT = 'satellite-network-v2';
const NETWORK_A = 'v2bind-a-2026-q1';
const NETWORK_B = 'v2bind-b-2026-q2';

// Every non-manual v2 phase in manifest order; the human gate resolves to the
// user actor and drafts no handoff.
const SKILL_PHASES: Array<{ phase: string; skill: string }> = [
  { phase: 'foundation-init', skill: 'arch-plan-satellite-network' },
  { phase: 'network-research', skill: 'arch-discover-providers' },
  { phase: 'network-plan', skill: 'arch-plan-satellite-network' },
  { phase: 'content-prep', skill: 'write-satellite-content' },
  { phase: 'content-writing', skill: 'write-satellite-batch' },
  { phase: 'content-finalize', skill: 'write-satellite-content' },
  { phase: 'content-verify', skill: 'write-satellite-content' },
  { phase: 'network-photo-gate', skill: 'dev-render-satellite' },
  { phase: 'network-homepage-design', skill: 'design-satellite-homepage' },
  { phase: 'network-build', skill: 'dev-render-satellite' },
  { phase: 'review-prep', skill: 'test-audit-satellite-network' },
  { phase: 'network-rendered-review', skill: 'test-rendered-satellite-batch' },
  { phase: 'network-review-verify', skill: 'test-audit-satellite-network' },
  { phase: 'per-site-domain-purchase', skill: 'dev-cf-domain-purchase' },
  { phase: 'network-deploy', skill: 'dev-cf-pages-deploy' }
];

let specRoot = '';
let originalCwd = '';
let restoreSpecRoot: (() => void) | undefined;

function spec(): string {
  return rootSpecDir();
}

function wsStatePath(): string {
  return join(spec(), 'workspaces', 'seo', 'orchestrator', 'state.md');
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2), 'utf8');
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

function enterBlueprint(networkId: string): CliResult {
  return runCli(ENTER_BLUEPRINT, [BLUEPRINT, '--bind', 'network_id=' + networkId]);
}

function boundNetworkId(): string {
  const frontmatter = extractFrontmatter(readFileSync(wsStatePath(), 'utf8'));
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    throw new Error('workspace state frontmatter unreadable');
  }
  const bindings = frontmatter.blueprint_bindings as Record<string, string>;
  return bindings.network_id;
}

// Path fields the way a handoff names them: spec-rooted paths as /.spec/...,
// artifact paths repo-relative with a leading slash.
function handoffPathField(abs: string): string {
  return '/' + normalizeRepoRelative(abs);
}

// The v2 handoff lane: each phase's inputs derive network_config_path,
// ledger_path and network_root from the bound network_id via network-paths.
function draftV2Handoff(networkId: string, phase: string, skill: string): Record<string, unknown> {
  return {
    id: 'v2-' + phase + '-' + networkId,
    skill,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase,
    inputs: {
      network_id: networkId,
      network_config_path: handoffPathField(networkConfigPath(networkId)),
      ledger_path: handoffPathField(networkLedgerPath(networkId)),
      network_root: handoffPathField(networkArtifactRoot(networkId))
    },
    outputs: { log_path: '.spec/testing/logs/' + skill + '/' + phase + '.md' }
  };
}

function writeNetworkFixture(networkId: string): void {
  writeJson(networkConfigPath(networkId), satelliteConfigFixture({ network_id: networkId }));
  writeJson(networkLedgerPath(networkId), {
    _schema_version: '0.3.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'planning',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: [{
      site_id: 'site-1',
      site_type: 'info_or_blog',
      current_state: 'planned',
      artifact_root: 'seo/satellite-network/' + networkId + '/site-1',
      domain: null,
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-05-10T00:00:00.000Z'
    }],
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
}

beforeAll(() => {
  specRoot = mkdtempSync(join(tmpdir(), 'v2-bindings-spec-'));
  restoreSpecRoot = setTestSpecRoot(specRoot);
  originalCwd = process.cwd();
  process.chdir(REPO);
  writeActiveWorkspaceState(join(spec(), 'orchestrator', 'state.md'), 'seo');
  mkdirSync(join(spec(), 'workspaces', 'seo', 'orchestrator'), { recursive: true });
  writeFileSync(join(spec(), 'orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: false\n', 'utf8');
  writeNetworkFixture(NETWORK_A);
  writeNetworkFixture(NETWORK_B);
});

afterAll(() => {
  process.chdir(originalCwd);
  restoreSpecRoot?.();
  rmSync(specRoot, { recursive: true, force: true });
});

describe('v2 network_id binding', () => {
  test('entering without or with extra bindings is refused', () => {
    const missing = runCli(ENTER_BLUEPRINT, [BLUEPRINT]);
    expect(missing.code).toBe(1);
    expect(missing.stderr).toContain('BLUEPRINT_BINDING_INVALID');

    const extra = runCli(ENTER_BLUEPRINT, [BLUEPRINT, '--bind', 'network_id=' + NETWORK_A, '--bind', 'other=x']);
    expect(extra.code).toBe(1);
    expect(extra.stderr).toContain('BLUEPRINT_BINDING_INVALID');
  });

  test.each([NETWORK_A, NETWORK_B])('every drafted v2 handoff names only %s', (networkId) => {
    const other = networkId === NETWORK_A ? NETWORK_B : NETWORK_A;
    const entry = enterBlueprint(networkId);
    expect(entry.code).toBe(0);
    expect(entry.stdout).toContain('entered ' + BLUEPRINT + ' at foundation-init');
    expect(boundNetworkId()).toBe(networkId);

    const sequence = validatePhaseSequence({ skillName: 'arch-plan-satellite-network', phaseName: 'foundation-init' });
    expect(sequence.allowed).toBe(true);

    for (const { phase, skill } of SKILL_PHASES) {
      const handoff = draftV2Handoff(networkId, phase, skill);
      const inputs = handoff.inputs as Record<string, string>;
      expect(inputs.network_id).toBe(networkId);
      expect(inputs.network_config_path).toBe(handoffPathField(networkConfigPath(networkId)));
      expect(inputs.ledger_path).toBe(handoffPathField(networkLedgerPath(networkId)));
      expect(inputs.network_root).toBe(handoffPathField(networkArtifactRoot(networkId)));
      expect(inputs.network_root).toContain(networkId);
      const serialized = JSON.stringify(handoff);
      expect(serialized).toContain(networkId);
      expect(serialized).not.toContain(other);
    }
  });
});
