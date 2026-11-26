/**
 * Completion result notice (outcome-delivery criterion 1).
 *
 * Every completion kind, on a background (agent-bound) record and a
 * foreground record, queues one notice line stating the outcome; every
 * non-success kind also names its failure code, the file and field where
 * the failure names them, and the log path or that no log exists. No
 * failure kind is reported as complete or passed. completeDispatch returns
 * the same line, so a record-less completion still has a result to deliver.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import { mutateHookStateStrict, readHookState } from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import { completeDispatch, recordLeftoverProblems } from '../posttool/skill-completion';
import { readTriageProblems, recordAnswer } from '../infrastructure/residue-triage';
import { readLogFacts } from '../infrastructure/log-facts';
import type { ParsedHandoff } from '../types';

const SESSION = 'sess-result-notice';
const SKILL = 'test-result-worker';
const GATED_SKILL = 'test-result-gated';
const POSITIONAL_SKILL = 'test-result-positional';

let project: TempProjectRoot;
let previousCwd = '';

beforeAll(() => {
  project = createTempProjectRoot('completion-result-notice-');
  resetWorkspaceCache();
  previousCwd = process.cwd();
  process.chdir(project.root);
  for (const name of [SKILL, GATED_SKILL]) {
    const skillDir = path.join(project.root, '.claude', 'skills', name);
    fs.mkdirSync(skillDir, { recursive: true });
    fs.writeFileSync(
      path.join(skillDir, 'SKILL.md'),
      '---\nname: ' + name + '\nversion: "1.0.0"\ndescription: "Fixture skill"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + name + '\n'
    );
  }
  const gatedDir = path.join(project.root, '.claude', 'skills', GATED_SKILL);
  const positionalDir = path.join(project.root, '.claude', 'skills', POSITIONAL_SKILL);
  fs.mkdirSync(positionalDir, { recursive: true });
  fs.writeFileSync(
    path.join(positionalDir, 'SKILL.md'),
    '---\nname: ' + POSITIONAL_SKILL + '\nversion: "1.0.0"\ndescription: "Positional fixture skill"\ncontext: fork\nargument-kind: positional\noutput-type: log\n---\n\n# ' + POSITIONAL_SKILL + '\n'
  );
  fs.writeFileSync(path.join(gatedDir, 'gate-fail.ts'), 'process.exit(1);\n');
  fs.writeFileSync(
    path.join(gatedDir, 'verification-gates.json'),
    JSON.stringify({ gates: [{ id: 'always-fail', type: 'script', script: 'gate-fail.ts', blocking: true }] })
  );
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

beforeEach(() => {
  resetHookState();
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
});

type Channel = 'background' | 'foreground';

interface Run {
  logPath: string;
  windowKey: string;
  returned: string | null;
}

function writeRepoFile(rel: string, content: string): void {
  const absolute = path.join(project.root, rel.replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, content);
}

function factsLog(skill: string, result: string, coverage: string): string {
  return '---\nskill: ' + skill + '\nresult: ' + result + '\n' + coverage + '\nunits: []\ninventory: []\n---\n\n# Execution Log\n';
}

const COMPLETE = 'coverage: complete';
const RESIDUE = 'coverage:\n  residue: [header checks]';

function seed(label: string, channel: Channel, skill: string): SkillDispatch {
  const handoffPath = '.spec/orchestrator/handoffs/result-' + label + '-' + channel + '.json';
  const dispatch: SkillDispatch = {
    session_id: SESSION,
    tool_use_id: 'tu-' + label + '-' + channel,
    skill,
    handoff_path: handoffPath,
    log_path: '.spec/testing/logs/' + skill + '/result-' + label + '-' + channel + '.md',
    window_key: normalizeRepoRelative(handoffPath),
    opened_at: Date.now() - 1000,
    ...(channel === 'background' ? { agent_id: 'agent-' + label } : {})
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[dispatch.window_key] = dispatch;
  });
  return dispatch;
}

function handoffFor(logPath: string, extraOutputs: Record<string, string> = {}): ParsedHandoff {
  return { id: 'handoff-' + logPath, skill: SKILL, mode: 'direct', inputs: {}, outputs: { log_path: logPath, ...extraOutputs } };
}

function noticeOf(run: Run): string {
  return readHookState(true).skill_dispatches?.[run.windowKey]?.notice_line ?? '';
}

function expectDelivered(run: Run): string {
  const notice = noticeOf(run);
  expect(notice, 'one notice line is queued on the record').not.toBe('');
  expect(run.returned, 'completeDispatch returns the queued line').toBe(notice);
  return notice;
}

// The property a blocked notice must hold: it states outcome blocked with
// its failure code and names the file/field/log context. Detail text prints
// verbatim (K3b), so words like "complete" may appear inside it — what
// matters is the notice never reads as a passed completion.
function expectBlocked(notice: string, code: string): void {
  expect(notice).toContain('blocked');
  expect(notice).toContain(code);
  expect(notice).not.toMatch(/Skill \S+ passed/);
}

const KINDS: Array<{ kind: string; run: (channel: Channel) => Run; check: (notice: string, run: Run) => void }> = [
  {
    kind: 'success',
    run: (channel) => {
      const dispatch = seed('success', channel, SKILL);
      const deliverable = 'deliverables/success-' + channel + '.md';
      writeRepoFile(deliverable, '# Ok\n');
      writeRepoFile(dispatch.log_path, factsLog(SKILL, 'DONE', COMPLETE));
      const returned = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: handoffFor(dispatch.log_path, { deliverable_path: deliverable }) });
      return { logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null };
    },
    check: (notice, run) => {
      expect(notice).toContain('passed');
      expect(notice).toContain(run.logPath);
      expect(notice).not.toContain('blocked');
    }
  },
  {
    kind: 'ordinary FAILED',
    run: (channel) => {
      const dispatch = seed('failed', channel, SKILL);
      writeRepoFile(dispatch.log_path, factsLog(SKILL, 'FAILED', COMPLETE));
      const returned = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: handoffFor(dispatch.log_path) });
      return { logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null };
    },
    check: (notice, run) => {
      expectBlocked(notice, 'LOG_RESULT_FAILED');
      expect(notice).toContain(run.logPath);
      expect(notice).toContain('result');
    }
  },
  {
    kind: 'FAILED with residue',
    run: (channel) => {
      const dispatch = seed('failed-residue', channel, SKILL);
      writeRepoFile(dispatch.log_path, factsLog(SKILL, 'FAILED', RESIDUE));
      const returned = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: handoffFor(dispatch.log_path) });
      return { logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null };
    },
    check: (notice, run) => {
      expectBlocked(notice, 'LOG_FACTS_UNRESOLVED');
      expect(notice).toContain(run.logPath);
      expect(notice).toContain('coverage');
    }
  },
  {
    kind: 'PARTIAL with residue',
    run: (channel) => {
      const dispatch = seed('partial', channel, SKILL);
      writeRepoFile(dispatch.log_path, factsLog(SKILL, 'PARTIAL', RESIDUE));
      const returned = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: handoffFor(dispatch.log_path) });
      return { logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null };
    },
    check: (notice, run) => {
      expectBlocked(notice, 'LOG_RESIDUE');
      expect(notice).toContain(run.logPath);
      expect(notice).toContain('coverage');
      expect(notice).toContain('header checks');
    }
  },
  {
    kind: 'HALT',
    run: (channel) => {
      const dispatch = seed('halt', channel, SKILL);
      writeRepoFile(dispatch.log_path, factsLog(SKILL, 'DONE', COMPLETE));
      const returned = completeDispatch(dispatch, {
        skillName: SKILL,
        argsPath: dispatch.handoff_path,
        handoff: handoffFor(dispatch.log_path),
        terminalEvidence: 'HALT: MISSING_INPUT: [scope]'
      });
      return { logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null };
    },
    check: (notice, run) => {
      expectBlocked(notice, 'HALT');
      expect(notice).toContain('MISSING_INPUT');
      expect(notice).toContain('scope');
      expect(notice).toContain(run.logPath);
    }
  },
  {
    kind: 'gate failure',
    run: (channel) => {
      const dispatch = seed('gate', channel, GATED_SKILL);
      writeRepoFile(dispatch.log_path, factsLog(GATED_SKILL, 'DONE', COMPLETE));
      // Consume-only: the outside runner records the attempt-bound run
      // the completion consumes into the blocked notice.
      const handoff = handoffFor(dispatch.log_path);
      const gateResult = executeVerificationGates({
        skillName: GATED_SKILL,
        handoff,
        phase: 'direct-mode',
        attempt: { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at }
      });
      if (gateResult.error !== null) throw new Error(`executeVerificationGates: ${gateResult.error}`);
      const returned = completeDispatch(dispatch, { skillName: GATED_SKILL, argsPath: dispatch.handoff_path, handoff });
      return { logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null };
    },
    check: (notice, run) => {
      expectBlocked(notice, 'GATE_FAILED');
      expect(notice).toContain('always-fail');
      expect(notice).toContain('gate-fail.ts');
      expect(notice).toContain(run.logPath);
    }
  },
  {
    kind: 'deliverable verification failure',
    run: (channel) => {
      const dispatch = seed('verify', channel, SKILL);
      writeRepoFile(dispatch.log_path, factsLog(SKILL, 'DONE', COMPLETE));
      const returned = completeDispatch(dispatch, {
        skillName: SKILL,
        argsPath: dispatch.handoff_path,
        handoff: handoffFor(dispatch.log_path, { deliverable_path: 'missing/verify-' + channel + '.md' })
      });
      return { logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null };
    },
    check: (notice, run) => {
      expectBlocked(notice, 'VERIFICATION_FAILED');
      expect(notice).toContain('missing/verify-');
      expect(notice).toContain(run.logPath);
    }
  },
  {
    kind: 'run without its log',
    run: (channel) => {
      const dispatch = seed('nolog', channel, SKILL);
      const returned = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: handoffFor(dispatch.log_path) });
      return { logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null };
    },
    check: (notice, run) => {
      expectBlocked(notice, 'NO_LOG');
      expect(notice).toContain(run.logPath);
      expect(notice).toContain('outputs.log_path');
      expect(notice).toMatch(/log: none/i);
    }
  }
];

describe('completion result notice', () => {
  for (const channel of ['background', 'foreground'] as const) {
    for (const entry of KINDS) {
      test(entry.kind + ' on a ' + channel + ' dispatch states its result', () => {
        const run = entry.run(channel);
        entry.check(expectDelivered(run), run);
      });
    }
  }

  test('a record-less completion returns its result line', () => {
    const logPath = '.spec/testing/logs/' + SKILL + '/result-recordless.md';
    // halt-record round 4: the production recordless callers are retained
    // drains carrying the run's admission time; without it no log can be
    // proven this run's product and the completion never reads one.
    const admission = Date.now();
    writeRepoFile(logPath, factsLog(SKILL, 'PARTIAL', RESIDUE));
    const returned = completeDispatch(null, { skillName: SKILL, argsPath: '', handoff: handoffFor(logPath), opened_at: admission });
    const line = returned ?? '';
    expectBlocked(line, 'LOG_RESIDUE');
    expect(line).toContain(logPath);
  });
});

// positional-fork-completion: a positional dispatch's record is keyed by its
// bare argument and carries no handoff, so no log path.
function seedPositional(label: string, channel: Channel): SkillDispatch {
  const args = 'acme-' + label + '-' + channel;
  const dispatch: SkillDispatch = {
    session_id: SESSION,
    tool_use_id: 'tu-positional-' + label + '-' + channel,
    skill: POSITIONAL_SKILL,
    handoff_path: args,
    log_path: '',
    window_key: normalizeRepoRelative(args),
    opened_at: Date.now() - 1000,
    ...(channel === 'background' ? { agent_id: 'agent-positional-' + label } : {})
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[dispatch.window_key] = dispatch;
  });
  return dispatch;
}

function completePositional(label: string, channel: Channel, extra: { terminalEvidence?: string; toolOutput?: string; skillFailure?: string } = {}): Run {
  const dispatch = seedPositional(label, channel);
  const returned = completeDispatch(dispatch, { skillName: POSITIONAL_SKILL, argsPath: dispatch.handoff_path, handoff: null, ...extra });
  return { logPath: '', windowKey: dispatch.window_key, returned: returned ?? null };
}

describe('positional completion', () => {
  for (const channel of ['background', 'foreground'] as const) {
    test('a positional run with no log and no failure signal passes on a ' + channel + ' dispatch', () => {
      const notice = expectDelivered(completePositional('pass', channel, { terminalEvidence: 'DONE' }));
      expect(notice).toContain('Skill ' + POSITIONAL_SKILL + ' passed');
      expect(notice).not.toContain('blocked');
      expect(notice).not.toContain('NO_LOG');
    });

    test('a positional HALT still blocks HALT on a ' + channel + ' dispatch', () => {
      expectBlocked(expectDelivered(completePositional('halt', channel, { terminalEvidence: 'HALT: MISSING_INPUT: [partner]' })), 'HALT');
    });

    test('a positional failed status still blocks STATUS_FAILED on a ' + channel + ' dispatch', () => {
      expectBlocked(expectDelivered(completePositional('status', channel, { terminalEvidence: 'status: failed' })), 'STATUS_FAILED');
    });

    test('a positional skill failure still blocks SKILL_FAILURE on a ' + channel + ' dispatch', () => {
      expectBlocked(expectDelivered(completePositional('skillfail', channel, { skillFailure: 'spawn ENOENT' })), 'SKILL_FAILURE');
    });

    test('a positional run returning Log: to a FAILED log blocks LOG_RESULT_FAILED on a ' + channel + ' dispatch', () => {
      const logPath = '.spec/testing/logs/' + POSITIONAL_SKILL + '/positional-failed-' + channel + '.md';
      writeRepoFile(logPath, factsLog(POSITIONAL_SKILL, 'FAILED', COMPLETE));
      const notice = expectDelivered(completePositional('logfailed', channel, { toolOutput: 'DONE\nLog: ' + logPath }));
      expectBlocked(notice, 'LOG_RESULT_FAILED');
      expect(notice).toContain(logPath);
    });

    test('a handoff skill with no log path still blocks NO_LOG on a ' + channel + ' dispatch', () => {
      const dispatch = seed('handoff-nolog', channel, SKILL);
      const returned = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff: null, terminalEvidence: 'DONE' });
      const notice = expectDelivered({ logPath: '', windowKey: dispatch.window_key, returned: returned ?? null });
      expectBlocked(notice, 'NO_LOG');
      expect(notice).toMatch(/log: none/i);
    });

    test('an unknown skill with no log path still blocks NO_LOG on a ' + channel + ' dispatch', () => {
      const dispatch = seed('unknown-nolog', channel, 'test-result-unregistered');
      const returned = completeDispatch(dispatch, { skillName: 'test-result-unregistered', argsPath: dispatch.handoff_path, handoff: null, terminalEvidence: 'DONE' });
      const notice = expectDelivered({ logPath: '', windowKey: dispatch.window_key, returned: returned ?? null });
      expectBlocked(notice, 'NO_LOG');
    });
  }
});

// halt-outranks-residue: a run that logs residue and returns a HALT line
// reports the halt (the operator acts, then re-runs) while its residue
// still files as triage problems exactly as a LOG_RESIDUE completion does.
describe('halt outranks residue', () => {
  const POSITIONAL = 'test-result-halt-positional';

  beforeAll(() => {
    const skillDir = path.join(project.root, '.claude', 'skills', POSITIONAL);
    fs.mkdirSync(skillDir, { recursive: true });
    fs.writeFileSync(
      path.join(skillDir, 'SKILL.md'),
      '---\nname: ' + POSITIONAL + '\nversion: "1.0.0"\ndescription: "Fixture skill"\nargument-kind: positional\n---\n\n# ' + POSITIONAL + '\n'
    );
  });

  function complete(label: string, channel: Channel, result: string, coverage: string, terminalEvidence?: string): Run {
    const dispatch = seed(label, channel, SKILL);
    writeRepoFile(dispatch.log_path, factsLog(SKILL, result, coverage));
    const returned = completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff: handoffFor(dispatch.log_path),
      ...(terminalEvidence === undefined ? {} : { terminalEvidence })
    });
    return { logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null };
  }

  function triageShape(windowKey: string): string[] {
    return readTriageProblems()
      .filter((problem) => problem.dispatch === windowKey)
      .map((problem) => [problem.kind, problem.obligation, String(problem.acceptable)].join('|'))
      .sort();
  }

  for (const channel of ['background', 'foreground'] as const) {
    test('a PARTIAL residue log with HALT reports HALT naming the code and log on a ' + channel + ' dispatch', () => {
      const run = complete('halt-residue', channel, 'PARTIAL', RESIDUE, 'HALT: LENS_REVIEW_PENDING: operator reviews the gallery, then re-run');
      const notice = expectDelivered(run);
      expectBlocked(notice, 'HALT');
      expect(notice).not.toContain('LOG_RESIDUE');
      expect(notice).toContain('LENS_REVIEW_PENDING');
      expect(notice).toContain(run.logPath);
    });

    test('a residue log with HALT: REVIEW_EVIDENCE_MISSING still blocks HALT on a ' + channel + ' dispatch', () => {
      const run = complete('halt-review', channel, 'PARTIAL', RESIDUE, 'HALT: REVIEW_EVIDENCE_MISSING');
      const notice = expectDelivered(run);
      expectBlocked(notice, 'HALT');
      expect(notice).not.toContain('LOG_RESIDUE');
      expect(notice).toContain('REVIEW_EVIDENCE_MISSING');
    });

    test('a residue log with HALT records the same triage problems as a LOG_RESIDUE completion on a ' + channel + ' dispatch', () => {
      const plain = complete('residue-plain', channel, 'PARTIAL', RESIDUE);
      const halted = complete('residue-halted', channel, 'PARTIAL', RESIDUE, 'HALT: LENS_REVIEW_PENDING');
      const plainShape = triageShape(plain.windowKey);
      expect(plainShape.length).toBeGreaterThan(0);
      expect(triageShape(halted.windowKey)).toEqual(plainShape);
    });

    test('the dispatch failure evidence of a residue log with HALT names the halt line on a ' + channel + ' dispatch', () => {
      const line = 'HALT: LENS_REVIEW_PENDING: operator reviews the gallery';
      const run = complete('halt-evidence', channel, 'PARTIAL', RESIDUE, line);
      expect(readHookState(true).skill_dispatches?.[run.windowKey]?.failure_evidence).toBe(line);
    });

    test('a FAILED log with HALT still blocks LOG_RESULT_FAILED on a ' + channel + ' dispatch', () => {
      expectBlocked(expectDelivered(complete('failed-halt', channel, 'FAILED', COMPLETE, 'HALT: LENS_REVIEW_PENDING')), 'LOG_RESULT_FAILED');
    });

    test('an unresolved-facts log with HALT still blocks LOG_FACTS_UNRESOLVED on a ' + channel + ' dispatch', () => {
      expectBlocked(expectDelivered(complete('unresolved-halt', channel, 'FAILED', RESIDUE, 'HALT: LENS_REVIEW_PENDING')), 'LOG_FACTS_UNRESOLVED');
    });

    test('a residue log with a failed status and no HALT still blocks LOG_RESIDUE on a ' + channel + ' dispatch', () => {
      const notice = expectDelivered(complete('residue-status', channel, 'PARTIAL', RESIDUE, 'status: failed'));
      expectBlocked(notice, 'LOG_RESIDUE');
      expect(notice).not.toContain('STATUS_FAILED');
    });

    test('an accepted residue with HALT reports HALT on a ' + channel + ' dispatch', () => {
      const dispatch = seed('accepted-halt', channel, SKILL);
      writeRepoFile(dispatch.log_path, factsLog(SKILL, 'PARTIAL', RESIDUE));
      const handoff = handoffFor(dispatch.log_path);
      const problems = recordLeftoverProblems(dispatch.log_path, readLogFacts(dispatch.log_path, null), 'direct-mode', {
        dispatchKey: dispatch.window_key,
        attempt: { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at },
        handoff,
        handoffPath: dispatch.handoff_path
      });
      expect(problems.length).toBeGreaterThan(0);
      for (const problem of problems) {
        recordAnswer(problem.problem_id, 'good enough', 'ok', 'operator', { phase: 'direct-mode', enteredAt: null });
      }
      const returned = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff, terminalEvidence: 'HALT: LENS_REVIEW_PENDING' });
      const notice = expectDelivered({ logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null });
      expectBlocked(notice, 'HALT');
      expect(notice).not.toContain('LOG_RESIDUE');
    });

    test('a positional completion with no handoff and no log reporting HALT blocks HALT on a ' + channel + ' dispatch', () => {
      const dispatch = seed('positional-halt', channel, POSITIONAL);
      const returned = completeDispatch(dispatch, { skillName: POSITIONAL, argsPath: dispatch.handoff_path, handoff: null, terminalEvidence: 'HALT: MISSING_INPUT: [partner]' });
      const notice = expectDelivered({ logPath: '', windowKey: dispatch.window_key, returned: returned ?? null });
      expectBlocked(notice, 'HALT');
      expect(notice).toContain('MISSING_INPUT');
    });
  }
});

// script-outcome-sidecar: the completion hook reads the outcome through the
// sidecar and staleness keys on the sidecar's mtime, never the agent-touched
// log body. The handoff ids match because handoffFor stamps 'handoff-<log>'.
function writeSidecarFixture(logPath: string, result: string, handoffId: string): void {
  writeRepoFile(logPath, '# session notes\n\nresidue coverage: leftover obligation\nHALT: AGENT_PROSE_LINE\n');
  writeRepoFile(logPath + '.facts.yaml',
    'skill: ' + SKILL + '\nresult: ' + result + '\ncoverage: complete\nhandoff_id: ' + handoffId + '\n');
}

function backdate(logPath: string, mtimeMs: number, includeLog: boolean): void {
  const absolute = (rel: string): string => path.join(project.root, rel.replace(/^\/+/, ''));
  fs.utimesSync(absolute(logPath + '.facts.yaml'), new Date(mtimeMs), new Date(mtimeMs));
  if (includeLog) fs.utimesSync(absolute(logPath), new Date(mtimeMs), new Date(mtimeMs));
}

describe('completion result notice: script sidecar outcomes', () => {
  test('a DONE sidecar completes passed although the body carries residue text and a HALT line', () => {
    const dispatch = seed('sidecar-done', 'foreground', SKILL);
    const handoff = handoffFor(dispatch.log_path);
    writeSidecarFixture(dispatch.log_path, 'DONE', handoff.id as string);
    const returned = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });
    const notice = expectDelivered({ logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null });
    expect(notice).toContain('passed');
    expect(notice).not.toContain('LOG_RESIDUE');
    expect(notice).not.toContain('LOG_FACTS_UNRESOLVED');
  });

  test('a same-handoff retry whose sidecar predates the dispatch open is stale even though the agent touched the log', () => {
    const dispatch = seed('sidecar-stale', 'foreground', SKILL);
    const handoff = handoffFor(dispatch.log_path);
    writeSidecarFixture(dispatch.log_path, 'DONE', handoff.id as string);
    // Both files start old (the previous attempt's products); then the agent
    // touches only the log body, refreshing its mtime past opened_at.
    backdate(dispatch.log_path, dispatch.opened_at - 10000, true);
    fs.utimesSync(
      path.join(project.root, dispatch.log_path.replace(/^\/+/, '')),
      new Date(), new Date()
    );
    const returned = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });
    const notice = expectDelivered({ logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null });
    expectBlocked(notice, 'NO_LOG');
  });

  test('a fresh sidecar on a retried handoff completes passed (positive control)', () => {
    const dispatch = seed('sidecar-fresh', 'foreground', SKILL);
    const handoff = handoffFor(dispatch.log_path);
    writeSidecarFixture(dispatch.log_path, 'DONE', handoff.id as string);
    const returned = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });
    const notice = expectDelivered({ logPath: dispatch.log_path, windowKey: dispatch.window_key, returned: returned ?? null });
    expect(notice).toContain('passed');
  });
});
