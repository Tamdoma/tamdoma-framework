/**
 * gate-route-binding replay test (U4, criterion 5)
 *
 * Replays the committed recording of one real build-verify dispatch:
 * .claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/.
 * The forked dev-build-astro child read verification-gates.json and ran the
 * enabled route-bound gate scripts in order; this test proves the recorded
 * Bash invocations satisfy the gate-list contract for route 'build-verify':
 * no invoked script is absent from the list (subroutine verifiers aside),
 * the enabled route-bound gates ran exactly once each in list order, and the
 * composition-coverage < architecture-compliance ordering when both run.
 * Extraction derives from child-transcript.jsonl; commands.json is metadata
 * and is asserted to mirror the transcript-derived list.
 * Pure replay: no network, no claude spawn.
 */

import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const REC = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'gate-route-binding', 'recordings', 'build-verify');
const GATES_FILE = path.join(ROOT, 'skills', 'dev-build-astro', 'verification-gates.json');
const ROUTE = 'build-verify';

interface Gate {
  id: string;
  routes?: string[];
  enabled?: boolean;
  script?: string;
}

interface CommandRow { command: string; script: string; argv: string[] }

interface TranscriptEntryShape {
  type?: string;
  message?: {
    model?: string;
    content?: { name?: string; input?: { command?: string } }[];
  };
}

function readJson<T>(abs: string): T {
  return JSON.parse(fs.readFileSync(abs, 'utf8')) as T;
}

function transcriptEntries(): TranscriptEntryShape[] {
  return fs.readFileSync(path.join(REC, 'child-transcript.jsonl'), 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntryShape);
}

// Same extraction as the record driver: Bash tool_use command lines that
// invoke a scripts/verify-* entry through bun/node, in transcript order.
// grep/read mentions of a script path are not invocations. Subroutine
// verifiers (metadata-boundary, content-specimen) are documented in
// post-build-gate.md as non-gate-list entries, so they may appear here but
// never in expectedGateList() output.
function recordedVerifyScripts(entries: TranscriptEntryShape[]): { script: string; command: string }[] {
  // Script path may arrive via a shell variable ($S/verify-404.js); match
  // any verify-* basename after the runner, normalized to scripts/<basename>.
  const pattern = /(?:^|[\s;&|"'\x60]|\$\()(?:bun|bunx|node)\s+\S*?(verify-[\w.-]+\.(?:js|ts))/g;
  const rows: { script: string; command: string }[] = [];
  for (const entry of entries) {
    if (entry.type !== 'assistant') continue;
    for (const part of entry.message?.content ?? []) {
      if (part.name !== 'Bash') continue;
      const command = part.input?.command ?? '';
      for (const match of command.matchAll(pattern)) {
        rows.push({ script: 'scripts/' + match[1], command });
      }
    }
  }
  return rows;
}


describe('gate-route-binding build-verify recording', () => {
  // The child transcript and the gate file parse once for all five tests.
  const entries: TranscriptEntryShape[] = transcriptEntries();
  const recorded: { script: string; command: string }[] = recordedVerifyScripts(entries);
  const gates: { gates: Gate[] } = readJson<{ gates: Gate[] }>(GATES_FILE);
  const gateSet: Set<string> = new Set(gates.gates.map((gate) => gate.script ?? ''));
  const enabledOrder: { id: string; script: string }[] = gates.gates
    .filter((gate) => gate.enabled !== false && Array.isArray(gate.routes) && gate.routes.includes(ROUTE))
    .map((gate) => ({ id: gate.id, script: gate.script ?? '' }));

  test('recording carries the expected artifacts and one dev-build-astro dispatch', () => {
    for (const name of ['meta.json', 'session.json', 'child-transcript.jsonl', 'worker.log.md', 'commands.json', 'handoff.json']) {
      expect(fs.existsSync(path.join(REC, name)), name).toBe(true);
    }
    const session = readJson<{ session_id: string; dispatches: { skill: string }[] }>(path.join(REC, 'session.json'));
    expect(session.dispatches.length).toBe(1);
    expect(session.dispatches[0].skill).toBe('dev-build-astro');
    const handoff = readJson<{ route?: string; inputs?: { dist_root?: unknown } }>(path.join(REC, 'handoff.json'));
    expect(handoff.route).toBe(ROUTE);
    // dist_root must come from .build-published.json, never the handoff.
    expect(handoff.inputs?.dist_root).toBeUndefined();
    const meta = readJson<{ model?: unknown; child_models?: unknown; session_id?: unknown; leaf_revision?: unknown; captured_at?: unknown }>(path.join(REC, 'meta.json'));
    expect(meta.model).toBe('claude-sonnet-5-5');
    expect(meta.session_id).toBe(session.session_id);
    for (const key of ['child_models', 'leaf_revision', 'captured_at'] as const) {
      expect(meta[key] !== undefined && meta[key] !== null && meta[key] !== '', key).toBe(true);
    }
    // Criterion 11's required model stage: the transcript's assistant entries
    // are the forked child's messages; every observed model must be Sonnet 5.5.
    const transcriptModels = [...new Set(
      entries
        .filter((e) => e.type === 'assistant' && typeof e.message?.model === 'string')
        .map((e) => e.message!.model as string),
    )];
    expect(transcriptModels.length).toBeGreaterThan(0);
    for (const m of transcriptModels) expect(m).toBe('claude-sonnet-5-5');
    expect(meta.child_models).toEqual(['claude-sonnet-5-5']);
  });

  test('no recorded verify command names a gate script absent from the list', () => {
    const allowed = gateSet;
    const subroutine = new Set(['scripts/verify-metadata-boundary.js', 'scripts/verify-content-specimen.js']);
    expect(recorded.length, 'no verify-* invocations found in child transcript').toBeGreaterThan(0);
    for (const row of recorded) {
      expect(
        allowed.has(row.script) || subroutine.has(row.script),
        'unlisted verify invocation: ' + row.script,
      ).toBe(true);
    }
  });

  test('enabled route-bound gates ran exactly once each, in list order', () => {
    const recordedScripts = recorded.map((r) => r.script);
    // The recording predates deferred-gates-enable (brief C1), which turned
    // on the four deferred gates, predates the href-gate leaf (brief
    // criterion 6), which enabled a fifth gate after it, predates the
    // hero-first-paint leaf (brief criterion 6), which enabled a sixth, and
    // predates the lighthouse-floor leaf (brief criterion 6), which enabled
    // a seventh, and predates the form-declarations gate, an eighth;
    // re-recording needs a live claude-sonnet-5-5 run. Exclude those eight
    // here: the full current set launching in order is covered
    // by gate-route-binding-live-list tests and the real-script pass by
    // deferred-gates-enable tests.
    const deferred = new Set([
      'scripts/verify-astro-architecture.js',
      'scripts/verify-sitemap.js',
      'scripts/verify-consent-lifecycle.js',
      'scripts/verify-schema-conformance.js',
      'scripts/verify-href-gate.js',
      'scripts/verify-first-paint.js',
      'scripts/verify-lighthouse-floor.js',
      'scripts/verify-form-declarations.js',
    ]);
    const expected = enabledOrder
      .filter((g) => !deferred.has(g.script))
      .map((g) => g.script);
    const gateRuns = recordedScripts.filter((script) => gateSet.has(script));
    expect(gateRuns).toEqual(expected);
  });

  test('composition-coverage precedes architecture-compliance when both run', () => {
    const recordedScripts = recorded.map((r) => r.script);
    const composition = recordedScripts.indexOf('scripts/verify-composition-coverage.js');
    const architecture = recordedScripts.indexOf('scripts/verify-astro-architecture.js');
    if (composition !== -1 && architecture !== -1) {
      expect(composition).toBeLessThan(architecture);
    }
  });

  test('commands.json mirrors the transcript-derived list', () => {
    const commands = readJson<CommandRow[]>(path.join(REC, 'commands.json'));
    expect(commands.map((c) => c.script)).toEqual(recorded.map((r) => r.script));
    expect(commands.map((c) => c.command)).toEqual(recorded.map((r) => r.command));
  });
});
