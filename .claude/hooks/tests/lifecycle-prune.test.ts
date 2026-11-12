/**
 * lifecycle-prune Test (lifecycle-prune-references)
 *
 * Criterion proofs for reference-retaining lifecycle pruning
 * (Tamdoma/tamdoma-framework#361), adapted for the agent-ledger-files leaf:
 * - C1: a parent whose children stopped terminal more than one TTL before
 *   its next stop gets that stop recorded terminal, not suspended.
 * - C2: sessions keep every entry today's rule reaches — a session with a
 *   fresh entry, or one named by a surviving skill_dispatches record —
 *   and quiet unnamed sessions lose their whole folder; a missing child
 *   still reads child-not-terminal.
 * - Under the leaf the cleanup trigger is a recorder creating a session's
 *   ledger folder (converted spec root); the unconverted spec root keeps
 *   the pre-leaf per-entry prune inside pruneSkillDispatches. C3's
 *   source-text case is deleted: it read the text of pruneAgentLifecycle,
 *   a function this leaf removes; what it guarded (kept sessions are kept)
 *   is proven by the brief's criterion 5.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import {
  ageSessionFiles,
  expireCleanupClaims,
  ledgerConvertedEnv,
  ledgerEntriesForTest,
  readLedgerForTest,
  resetLedgerMode,
  seedLedgerEntry
} from './harness/ledger-harness';
import { resetWorkspaceCache, specPath } from '../infrastructure/paths';
import {
  claimDispatch,
  evaluateAgentStop,
  lifecycleKey,
  mutateHookStateStrict,
  readHookState,
  recordAgentLaunch,
  recordAgentStart,
  recordAgentStop,
  recordHandback,
  DECLARED_OUTPUT_WINDOW_TTL_MS
} from '../infrastructure/hook-state';
import type { AgentLifecycleEntry, HookStateData, SkillDispatch } from '../infrastructure/hook-state';

let project: TempProjectRoot;
let previousCwd = '';
// The checkout root, captured before beforeAll chdirs into the temp project
// root; tests run from the repo root per .claude/hooks/AREA.md.
const SOURCE_ROOT = process.cwd();

const SESSION = 'sess-prune';
const TTL = DECLARED_OUTPUT_WINDOW_TTL_MS;

beforeAll(() => {
  project = createTempProjectRoot('lifecycle-prune-');
  resetWorkspaceCache();
  previousCwd = process.cwd();
  process.chdir(project.root);
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

beforeEach(() => {
  resetLedgerMode();
});

function lifecycleOf(agentId: string, sessionId: string = SESSION): AgentLifecycleEntry | undefined {
  return readLedgerForTest(sessionId, agentId);
}

let triggerSeq = 0;
// A cleanup turn at `now` through the real trigger of the active mode:
// converted roots clean up when a recorder creates a session's ledger
// folder; the legacy path prunes inside pruneSkillDispatches, reached by a
// missing claimDispatch.
function pruneAt(now: number): void {
  if (ledgerConvertedEnv()) {
    // The dispatch TTL is a state prune, reached through a state mutation;
    // file-mode recorders never touch the state, so an expired dispatch
    // would still name its session and keep it.
    expect(claimDispatch('nonexistent-window', now)).toBe(false);
    expireCleanupClaims(0);
    recordAgentStart('sess-trigger' + (++triggerSeq), 'a1', now);
    return;
  }
  expect(claimDispatch('nonexistent-window', now)).toBe(false);
}

function lifecycleMap(): Record<string, AgentLifecycleEntry> {
  return ledgerEntriesForTest();
}

// Raw seed for entries whose age must sit more than one TTL in the past
// while the recorders' own now-parameter would not be enough (e.g. an
// already-terminal worker that must stay expired). Converted mode judges
// quiet by file times, so seeds that must read old are aged after writing.
function seedEntry(sessionId: string, agentId: string, fields: Partial<AgentLifecycleEntry>): void {
  seedLedgerEntry({
    session_id: sessionId,
    agent_id: agentId,
    launched_agents: [],
    launched_shells: [],
    events: [],
    updated_at: 0,
    ...fields
  });
}

function ageSession(sessionId: string, mtimeMs: number): void {
  if (ledgerConvertedEnv()) {
    ageSessionFiles(sessionId, mtimeMs);
  }
}

function seedDispatch(windowKey: string, fields: Partial<SkillDispatch>): void {
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[windowKey] = {
      session_id: SESSION,
      skill: 'test-prune-skill',
      handoff_path: '',
      log_path: '',
      window_key: windowKey,
      opened_at: 0,
      ...fields
    };
  });
}

describe('lifecycle retention', () => {
  test('C1: a parent stop after its children aged past one TTL is terminal', () => {
    const t0 = Date.now() - TTL - 60_000;
    const t1 = Date.now();
    const parent = 'a-parent01';
    const children = ['a-child001', 'a-child002', 'a-child003'];
    for (const child of children) {
      recordAgentLaunch(SESSION, parent, child, t0);
      recordAgentStart(SESSION, child, t0);
      recordAgentStop(SESSION, child, { offer: { state: 'not-offered', detail: null }, last_assistant_message: 'child done' }, t0 + 1);
    }
    recordAgentStart(SESSION, parent, t0);
    recordHandback(SESSION, parent, 'tu-parent-hb', 'parent report', t0 + 2);
    recordAgentStop(SESSION, parent, { offer: { state: 'offered', detail: 'offered' }, last_assistant_message: 'parent waiting' }, t0 + 3);
    // The parent resumes inside its TTL; a cleanup turn runs while its
    // children are a full TTL older than it is.
    recordAgentStart(SESSION, parent, t1);
    pruneAt(t1);

    const recorded = recordAgentStop(SESSION, parent, { offer: { state: 'offered', detail: 'offered' }, last_assistant_message: 'parent done' }, t1 + 1);
    expect(recorded.outcome, 'post-cleanup parent stop').toBe('terminal');
    expect(recorded.conditions, 'no child-not-terminal after retention').toEqual([]);
  });

  test('C2a: an aged child survives while its parent keeps the session fresh', () => {
    const t0 = Date.now() - TTL - 60_000;
    const t1 = Date.now();
    recordAgentLaunch(SESSION, 'a-parent02', 'a-child004', t0);
    ageSession(SESSION, t0); // converted: quiet needs old file times
    recordAgentStart(SESSION, 'a-parent02', t1); // parent refreshed past the horizon
    pruneAt(t1);
    expect(lifecycleOf('a-child004'), 'child kept through the fresh session').not.toBeUndefined();
  });

  test('C2b: an aged worker survives while its dispatch record names the session', () => {
    const t0 = Date.now() - TTL - 60_000;
    const t1 = Date.now();
    seedDispatch('win/worker', {
      agent_id: 'a-worker01',
      completed_at: t1 - 1_000 // retained: completed inside the TTL
    });
    seedEntry(SESSION, 'a-worker01', {
      events: [{ kind: 'stop', at: t0, outcome: 'terminal' }],
      updated_at: t0
    });
    seedEntry(SESSION, 'a-caller01', {
      events: [{ kind: 'stop', at: t0, outcome: 'terminal' }],
      updated_at: t0
    });
    mutateHookStateStrict((state: HookStateData) => {
      state.skill_dispatches!['win/worker'].caller_agent_id = 'a-caller01';
    });
    ageSession(SESSION, t0);
    pruneAt(t1);
    expect(lifecycleOf('a-worker01'), 'worker kept through the named session').not.toBeUndefined();
    expect(lifecycleOf('a-caller01'), 'caller kept through the named session').not.toBeUndefined();
  });

  test('C2c/d: quiet unnamed sessions lose their whole folder; an expired dispatch names nothing', () => {
    const t0 = Date.now() - TTL - 60_000;
    const t1 = Date.now();
    seedEntry(SESSION, 'a-orphan01', {
      events: [{ kind: 'stop', at: t0, outcome: 'terminal' }],
      updated_at: t0
    });
    seedDispatch('win/expired', {
      agent_id: 'a-stale001',
      completed_at: t0 // expired: completed more than one TTL ago
    });
    seedEntry(SESSION, 'a-stale001', {
      events: [{ kind: 'stop', at: t0, outcome: 'terminal' }],
      updated_at: t0
    });
    ageSession(SESSION, t0);
    pruneAt(t1);
    if (ledgerConvertedEnv()) {
      expect(lifecycleOf('a-orphan01'), 'quiet session entry deleted').toBeUndefined();
      expect(lifecycleOf('a-stale001'), 'an expired dispatch names no session').toBeUndefined();
      // The trigger's own fresh session counts toward nothing kept.
      expect(Object.keys(lifecycleMap()).filter((key) => key.startsWith(SESSION + ':')).length, 'only kept entries survive').toBe(0);
    } else {
      // The legacy root's pruneAgentLifecycle is gone with this leaf:
      // quiet entries persist in the key until conversion copies or
      // sweeps them.
      expect(lifecycleOf('a-orphan01'), 'legacy key keeps quiet entries').not.toBeUndefined();
      expect(lifecycleOf('a-stale001'), 'legacy key keeps named-stale entries').not.toBeUndefined();
    }
  });

  test('C2e: a missing child still reads child-not-terminal (locked exclusion)', () => {
    const t0 = Date.now() - TTL - 60_000;
    const t1 = Date.now();
    recordAgentLaunch(SESSION, 'a-parent03', 'a-gone0001', t0);
    recordAgentStart(SESSION, 'a-parent03', t1);
    pruneAt(t1);
    const verdict = evaluateAgentStop(readHookState(true), SESSION, 'a-parent03',
      { offer: { state: 'not-offered', detail: null } });
    expect(verdict.outcome).toBe('suspended');
    expect(verdict.conditions.some((c) => c.kind === 'child-not-terminal' && c.id === 'a-gone0001'),
      'a referenced id with no entry is never terminal evidence').toBe(true);
  });

  test('C2f: retention is session-wide — an aged grandchild survives through an aged child of a fresh root', () => {
    const t0 = Date.now() - TTL - 60_000;
    const t1 = Date.now();
    seedEntry(SESSION, 'a-grandch1', {
      events: [{ kind: 'stop', at: t0, outcome: 'terminal' }],
      updated_at: t0
    });
    seedEntry(SESSION, 'a-child005', {
      launched_agents: ['a-grandch1'],
      events: [{ kind: 'stop', at: t0, outcome: 'terminal' }],
      updated_at: t0
    });
    recordAgentLaunch(SESSION, 'a-grandpa1', 'a-child005', t0);
    ageSession(SESSION, t0); // everything in the session reads aged
    recordAgentStart(SESSION, 'a-grandpa1', t1); // only the root is fresh
    pruneAt(t1);
    expect(lifecycleOf('a-child005'), 'aged child of the fresh session is kept').not.toBeUndefined();
    expect(lifecycleOf('a-grandch1'), 'aged grandchild is kept with its session').not.toBeUndefined();
  });
});

// ============================================================================
// phase-leave-retention criterion 3: the prune pass deletes attempt_records
// whose handoff file no longer attributes a blueprint phase to them once one
// TTL has passed since preserved_at; it keeps them while a live dispatch
// record holds their window or a standing hard-break fact names their
// dispatch, and keeps attributed and under-horizon records.
// ============================================================================

describe('attempt-record TTL arm (phase-leave-retention C3)', () => {
  function attemptKey(windowKey: string, openedAt: number): string {
    return windowKey + ':' + openedAt;
  }

  function seedAttempt(windowKey: string, fields: Record<string, unknown>): string {
    const key = attemptKey(windowKey, 7000);
    mutateHookStateStrict((state) => {
      state.attempt_records = state.attempt_records || {};
      state.attempt_records[key] = {
        dispatch_id: windowKey,
        handoff_path: '',
        units: [],
        opened_at: 7000,
        completed_at: 7100,
        termination: null,
        preserved_at: Date.now(),
        ...fields
      };
    });
    return key;
  }

  function attemptsMap(): Record<string, unknown> {
    return readHookState(true).attempt_records ?? {};
  }

  function writeHandoffFile(rel: string, handoff: Record<string, unknown>): string {
    const abs = path.join(specPath('testing', 'handoffs', rel));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, JSON.stringify(handoff));
    return '/.spec/testing/handoffs/' + rel;
  }

  function blueprintHandoffFile(phase: string): Record<string, unknown> {
    return {
      $schema: 'handoff-v1', id: 'h-att', mode: 'blueprint', skill: 'test-prune-skill',
      blueprint: 'bp-ttl', phase, inputs: {}, outputs: { log_path: '/.spec/testing/logs/test-prune-skill/2026-11-12-a.md' }
    };
  }

  function pruneAttemptsAt(now: number): void {
    expect(claimDispatch('nonexistent-window', now)).toBe(false);
  }

  test('expired attempt with a missing handoff file is deleted', () => {
    const t1 = Date.now();
    const key = seedAttempt('win-missing', {
      handoff_path: '/.spec/testing/handoffs/gone.json',
      preserved_at: t1 - TTL - 1
    });
    pruneAttemptsAt(t1);
    expect(attemptsMap()[key], 'unattributed expired attempt deleted').toBeUndefined();
  });

  test('expired attempt with an unparsable handoff file is deleted', () => {
    const t1 = Date.now();
    const rel = path.join(specPath('testing', 'handoffs', 'broken.json'));
    fs.mkdirSync(path.dirname(rel), { recursive: true });
    fs.writeFileSync(rel, '{ not json');
    const key = seedAttempt('win-broken', {
      handoff_path: '/.spec/testing/handoffs/broken.json',
      preserved_at: t1 - TTL - 1
    });
    pruneAttemptsAt(t1);
    expect(attemptsMap()[key], 'unparsable handoff means no blueprint phase').toBeUndefined();
  });

  test('expired attempt with a direct-mode handoff is deleted; a blueprint-mode handoff keeps it', () => {
    const t1 = Date.now();
    const directPath = writeHandoffFile('direct.json', {
      $schema: 'handoff-v1', id: 'h-dir', mode: 'direct', skill: 'test-prune-skill',
      inputs: {}, outputs: { log_path: '/.spec/testing/logs/test-prune-skill/2026-11-12-d.md' }
    });
    const bpPath = writeHandoffFile('bp.json', blueprintHandoffFile('units'));
    const directKey = seedAttempt('win-direct', { handoff_path: directPath, preserved_at: t1 - TTL - 1 });
    const bpKey = seedAttempt('win-bp', { handoff_path: bpPath, preserved_at: t1 - TTL - 1 });
    pruneAttemptsAt(t1);
    expect(attemptsMap()[directKey], 'direct-mode handoff attributes no blueprint phase').toBeUndefined();
    expect(attemptsMap()[bpKey], 'blueprint-attributed attempt waits for its walk').toBeDefined();
  });

  test('the horizon boundary: expired deletes at the boundary, one ms under keeps', () => {
    const t1 = Date.now();
    const atBoundary = seedAttempt('win-edge', { preserved_at: t1 - TTL });
    const underBoundary = seedAttempt('win-fresh', { preserved_at: t1 - TTL + 1 });
    pruneAttemptsAt(t1);
    expect(attemptsMap()[atBoundary], 'preserved_at + TTL <= now deletes').toBeUndefined();
    expect(attemptsMap()[underBoundary], 'preserved_at + TTL > now keeps').toBeDefined();
  });

  test('a live dispatch record holding the window keeps the expired attempt', () => {
    const t1 = Date.now();
    const window = 'win-live-retry';
    const key = seedAttempt(window, { preserved_at: t1 - TTL - 1 });
    seedDispatch(window, { opened_at: t1, completed_at: undefined });
    pruneAttemptsAt(t1);
    expect(attemptsMap()[key], 'live retry holds predecessor evidence').toBeDefined();
  });

  test('a dispatch record whose window differs does not guard the attempt', () => {
    const t1 = Date.now();
    const key = seedAttempt('win-other', { preserved_at: t1 - TTL - 1 });
    seedDispatch('win-unrelated', { opened_at: t1 });
    pruneAttemptsAt(t1);
    expect(attemptsMap()[key], 'only a same-window live record guards').toBeUndefined();
  });

  test('a standing hard-break fact naming the dispatch keeps the expired attempt', () => {
    const t1 = Date.now();
    const window = 'win-break';
    const key = seedAttempt(window, { preserved_at: t1 - TTL - 1 });
    mutateHookStateStrict((state) => {
      state.hard_breaks = state.hard_breaks || {};
      state.hard_breaks['hb-guard'] = {
        boundary: 'execution', category: 'execution-failure', detail: 'broke',
        phase: 'units', dispatch: window, recorded_at: t1 - 1000
      };
    });
    pruneAttemptsAt(t1);
    expect(attemptsMap()[key], 'hard-break replacement evidence stays').toBeDefined();
  });

  test('a hard-break fact naming another dispatch does not guard', () => {
    const t1 = Date.now();
    const key = seedAttempt('win-nobreak', { preserved_at: t1 - TTL - 1 });
    mutateHookStateStrict((state) => {
      state.hard_breaks = state.hard_breaks || {};
      state.hard_breaks['hb-else'] = {
        boundary: 'execution', category: 'execution-failure', detail: 'broke',
        phase: 'units', dispatch: 'win-elsewhere', recorded_at: t1 - 1000
      };
    });
    pruneAttemptsAt(t1);
    expect(attemptsMap()[key], 'only a fact naming this dispatch guards').toBeUndefined();
  });
});
