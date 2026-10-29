/**
 * lifecycle-prune Test (lifecycle-prune-references)
 *
 * Criterion proofs for reference-retaining lifecycle pruning
 * (Tamdoma/tamdoma-framework#361):
 * - C1: a parent whose children stopped terminal more than one TTL before
 *   its next stop gets that stop recorded terminal, not suspended.
 * - C2: pruneAgentLifecycle deletes no entry reachable from a retained root
 *   (a surviving skill_dispatches record's agent_id/caller_agent_id, or a
 *   retained entry's launched_agents, transitively), still deletes expired
 *   unreachable entries, and a missing child still reads child-not-terminal.
 * - C3: DECLARED_OUTPUT_WINDOW_TTL_MS is unchanged and the comment above
 *   pruneAgentLifecycle states the reference-retention rule.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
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
  resetHookState();
});

function lifecycleOf(agentId: string, sessionId: string = SESSION): AgentLifecycleEntry | undefined {
  return readHookState(true).agent_lifecycle?.[lifecycleKey(sessionId, agentId)];
}

// A pruning write at `now` through the established tick: claimDispatch runs
// pruneSkillDispatches (and therefore pruneAgentLifecycle) before its key
// lookup, so a missing key prunes and returns false.
function pruneAt(now: number): void {
  expect(claimDispatch('nonexistent-window', now)).toBe(false);
}

function lifecycleMap(): Record<string, AgentLifecycleEntry> {
  return readHookState(true).agent_lifecycle ?? {};
}

// Raw seed for entries whose updated_at must sit more than one TTL in the
// past while the recorders' own now-parameter would not be enough (e.g. an
// already-terminal worker that must stay expired). Written through the same
// strict mutation the recorders use.
function seedEntry(sessionId: string, agentId: string, fields: Partial<AgentLifecycleEntry>): void {
  mutateHookStateStrict((state) => {
    state.agent_lifecycle = state.agent_lifecycle || {};
    state.agent_lifecycle[lifecycleKey(sessionId, agentId)] = {
      session_id: sessionId,
      agent_id: agentId,
      launched_agents: [],
      launched_shells: [],
      events: [],
      updated_at: 0,
      ...fields
    };
  });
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

describe('pruneAgentLifecycle retention', () => {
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
    // The parent resumes inside its TTL; a hook write prunes while its
    // children are a full TTL older than it is.
    recordAgentStart(SESSION, parent, t1);
    pruneAt(t1);

    const recorded = recordAgentStop(SESSION, parent, { offer: { state: 'offered', detail: 'offered' }, last_assistant_message: 'parent done' }, t1 + 1);
    expect(recorded.outcome, 'post-prune parent stop').toBe('terminal');
    expect(recorded.conditions, 'no child-not-terminal after retention').toEqual([]);
  });

  test('C2a: an expired child survives when its retained parent still lists it', () => {
    const t0 = Date.now() - TTL - 60_000;
    const t1 = Date.now();
    recordAgentLaunch(SESSION, 'a-parent02', 'a-child004', t0);
    recordAgentStart(SESSION, 'a-parent02', t1); // parent refreshed past the prune horizon
    pruneAt(t1);
    expect(lifecycleOf('a-child004'), 'child retained through launched_agents').not.toBeUndefined();
  });

  test('C2b: an expired worker survives while its dispatch record is retained', () => {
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
    pruneAt(t1);
    expect(lifecycleOf('a-worker01'), 'worker retained through dispatch agent_id').not.toBeUndefined();
    expect(lifecycleOf('a-caller01'), 'caller retained through caller_agent_id').not.toBeUndefined();
  });

  test('C2c/d: expired unreachable entries and agents of expired dispatches are deleted', () => {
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
    pruneAt(t1);
    expect(lifecycleOf('a-orphan01'), 'unreferenced expired entry deleted').toBeUndefined();
    expect(lifecycleOf('a-stale001'), 'an expired dispatch roots no retention').toBeUndefined();
    expect(Object.keys(lifecycleMap()).length, 'only retained entries survive').toBe(0);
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

  test('C2f: retention is transitive — an expired grandchild survives through an expired child of a fresh root', () => {
    const t0 = Date.now() - TTL - 60_000;
    const t1 = Date.now();
    // Descendants are inserted before the root so no single traversal in
    // insertion order can carry retention to the grandchild.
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
    recordAgentStart(SESSION, 'a-grandpa1', t1); // only the root is fresh
    pruneAt(t1);
    expect(lifecycleOf('a-child005'), 'expired child of the fresh root is retained').not.toBeUndefined();
    expect(lifecycleOf('a-grandch1'), 'expired grandchild is retained transitively').not.toBeUndefined();
  });

  test('C3: TTL constant is unchanged and the prune comment states the retention rule', () => {
    expect(DECLARED_OUTPUT_WINDOW_TTL_MS).toBe(3_600_000);
    const source = fs.readFileSync(
      path.join(SOURCE_ROOT, '.claude', 'hooks', 'infrastructure', 'hook-state-tracking.ts'), 'utf8');
    const fnAt = source.indexOf('function pruneAgentLifecycle');
    expect(fnAt, 'pruneAgentLifecycle exists').toBeGreaterThan(0);
    const commentBlock = source.slice(0, fnAt).match(/(\/\/[^\n]*\n)+\s*$/);
    expect(commentBlock, 'a line-comment block sits directly above pruneAgentLifecycle').not.toBeNull();
    expect(commentBlock![0], 'the comment states the retention rule').toMatch(/retain|referenc/i);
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
      blueprint: 'bp-ttl', phase, inputs: {}, outputs: { log_path: '/.spec/testing/logs/a.md' }
    };
  }

  test('expired attempt with a missing handoff file is deleted', () => {
    const t1 = Date.now();
    const key = seedAttempt('win-missing', {
      handoff_path: '/.spec/testing/handoffs/gone.json',
      preserved_at: t1 - TTL - 1
    });
    pruneAt(t1);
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
    pruneAt(t1);
    expect(attemptsMap()[key], 'unparsable handoff means no blueprint phase').toBeUndefined();
  });

  test('expired attempt with a direct-mode handoff is deleted; a blueprint-mode handoff keeps it', () => {
    const t1 = Date.now();
    const directPath = writeHandoffFile('direct.json', {
      $schema: 'handoff-v1', id: 'h-dir', mode: 'direct', skill: 'test-prune-skill',
      inputs: {}, outputs: { log_path: '/.spec/testing/logs/d.md' }
    });
    const bpPath = writeHandoffFile('bp.json', blueprintHandoffFile('units'));
    const directKey = seedAttempt('win-direct', { handoff_path: directPath, preserved_at: t1 - TTL - 1 });
    const bpKey = seedAttempt('win-bp', { handoff_path: bpPath, preserved_at: t1 - TTL - 1 });
    pruneAt(t1);
    expect(attemptsMap()[directKey], 'direct-mode handoff attributes no blueprint phase').toBeUndefined();
    expect(attemptsMap()[bpKey], 'blueprint-attributed attempt waits for its walk').toBeDefined();
  });

  test('the horizon boundary: expired deletes at the boundary, one ms under keeps', () => {
    const t1 = Date.now();
    const atBoundary = seedAttempt('win-edge', { preserved_at: t1 - TTL });
    const underBoundary = seedAttempt('win-fresh', { preserved_at: t1 - TTL + 1 });
    pruneAt(t1);
    expect(attemptsMap()[atBoundary], 'preserved_at + TTL <= now deletes').toBeUndefined();
    expect(attemptsMap()[underBoundary], 'preserved_at + TTL > now keeps').toBeDefined();
  });

  test('a live dispatch record holding the window keeps the expired attempt', () => {
    const t1 = Date.now();
    const window = 'win-live-retry';
    const key = seedAttempt(window, { preserved_at: t1 - TTL - 1 });
    seedDispatch(window, { opened_at: t1, completed_at: undefined });
    pruneAt(t1);
    expect(attemptsMap()[key], 'live retry holds predecessor evidence').toBeDefined();
  });

  test('a dispatch record whose window differs does not guard the attempt', () => {
    const t1 = Date.now();
    const key = seedAttempt('win-other', { preserved_at: t1 - TTL - 1 });
    seedDispatch('win-unrelated', { opened_at: t1 });
    pruneAt(t1);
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
    pruneAt(t1);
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
    pruneAt(t1);
    expect(attemptsMap()[key], 'only a fact naming this dispatch guards').toBeUndefined();
  });
});
