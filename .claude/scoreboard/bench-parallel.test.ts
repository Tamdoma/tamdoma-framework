/**
 * BENCH PARALLEL TESTS - proofs of the step-bench done-criteria for job (c):
 * the side-by-side check that fails loudly when the three agents serialize,
 * the fanout measure, and the committed prep input's shape.
 */

import { afterEach, describe, expect, test } from 'bun:test';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { checkSideBySide, computeFanout, checkPagesWritten, checkPrepInputShape, type AgentWindow } from './bench-parallel';

const cleanup: string[] = [];
afterEach(() => {
  for (const dir of cleanup.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function window(agent: string, firstAssistantTs: string, lastAssistantTs: string): AgentWindow {
  return { agent, firstAssistantTs, lastAssistantTs };
}

// Three agents truly side by side: every first precedes every other last.
const OVERLAPPING: AgentWindow[] = [
  window('agent-a', '2026-12-04T10:00:10.000Z', '2026-12-04T10:04:30.000Z'),
  window('agent-b', '2026-12-04T10:00:12.000Z', '2026-12-04T10:04:00.000Z'),
  window('agent-c', '2026-12-04T10:00:11.000Z', '2026-12-04T10:05:00.000Z'),
];

// The same work serialized: each agent starts after the previous ends.
const SERIALIZED: AgentWindow[] = [
  window('agent-a', '2026-12-04T10:00:10.000Z', '2026-12-04T10:01:30.000Z'),
  window('agent-b', '2026-12-04T10:01:45.000Z', '2026-12-04T10:03:00.000Z'),
  window('agent-c', '2026-12-04T10:03:10.000Z', '2026-12-04T10:05:00.000Z'),
];

describe('checkSideBySide', () => {
  test('T8: overlapping agents pass and serialized agents fail loudly naming the agents', () => {
    expect(checkSideBySide(OVERLAPPING).pass).toBe(true);
    const result = checkSideBySide(SERIALIZED);
    expect(result.pass).toBe(false);
    expect(result.failures.length).toBeGreaterThan(0);
    expect(result.failures.join('\n')).toMatch(/agent-/);
  });

  test('T8b: two overlapping agents and one late agent fail', () => {
    const partial: AgentWindow[] = [
      window('agent-a', '2026-12-04T10:00:10.000Z', '2026-12-04T10:01:30.000Z'),
      window('agent-b', '2026-12-04T10:00:12.000Z', '2026-12-04T10:01:40.000Z'),
      window('agent-c', '2026-12-04T10:02:00.000Z', '2026-12-04T10:05:00.000Z'),
    ];
    expect(checkSideBySide(partial).pass).toBe(false);
  });
});

describe('computeFanout', () => {
  test('T9: fanout is summed agent time over wall time', () => {
    // agents: 260s + 228s + 289s = 777s over a 300s wall
    const fanout: number = computeFanout(OVERLAPPING, 300_000);
    expect(fanout).toBeCloseTo(777 / 300, 3);
  });
});

describe('checkPrepInputShape', () => {
  test('T10: the committed prep input holds exactly the pre-dispatch files criterion 4 names', () => {
    const root: string = path.resolve(import.meta.dir, 'bench', 'prep-input');
    const result = checkPrepInputShape(root);
    expect(result.failures).toEqual([]);
    expect(result.ok).toBe(true);
  });

  test('T10b: a hook-state file inside the input fails the shape check', () => {
    const root: string = path.resolve(import.meta.dir, 'bench', 'prep-input');
    const scratch: string = mkdtempSync(path.join(tmpdir(), 'step-bench-input-'));
    cleanup.push(scratch);
    const copy: string = path.join(scratch, 'prep-input');
    cpSync(root, copy, { recursive: true });
    mkdirSync(path.join(copy, 'orchestrator'), { recursive: true });
    writeFileSync(path.join(copy, 'orchestrator', '.hook-state.json'), '{}\n');
    const withHookState = checkPrepInputShape(copy);
    expect(withHookState.ok).toBe(false);
    expect(withHookState.failures.join('\n')).toMatch(/hook-state/i);
  });
});

// ---------------------------------------------------------------------------
// T16 — reproduction of review A-F1: a trial whose agents wrote no pages must
// fail acceptance, never record a measurement (criterion 4)
// ---------------------------------------------------------------------------

describe('checkPagesWritten', () => {
  test('T16: a consumer missing a unit page file fails acceptance; one holding all passes', () => {
    const root: string = mkdtempSync(path.join(tmpdir(), 'step-bench-pages-'));
    cleanup.push(root);
    // two of the three unit pages exist under their handoff-declared paths
    mkdirSync(path.join(root, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', 'hollow-brook', 'service-pages'), { recursive: true });
    writeFileSync(path.join(root, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', 'hollow-brook', 'service-pages', 'bed-bugs.md'), 'page\n');
    writeFileSync(path.join(root, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', 'hollow-brook', 'service-pages', 'chatham-nj.md'), 'page\n');
    const handoffsDir: string = path.resolve(import.meta.dir, 'bench', 'prep-input', 'spec', 'workspaces', 'website', 'orchestrator', 'handoffs');
    const missing = checkPagesWritten(root, handoffsDir);
    expect(missing.ok).toBe(false);
    expect(missing.failures.join('\n')).toMatch(/new-providence-nj/);
    writeFileSync(path.join(root, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', 'hollow-brook', 'service-pages', 'new-providence-nj.md'), 'page\n');
    const complete = checkPagesWritten(root, handoffsDir);
    expect(complete.ok).toBe(true);
  });
});
