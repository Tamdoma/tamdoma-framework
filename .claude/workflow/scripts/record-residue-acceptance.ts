#!/usr/bin/env bun
/**
 * record-residue-acceptance.ts - record operator triage answers plus the
 * allowed gate transition in one checked state-boundary operation.
 *
 *   record-residue-acceptance.ts --report <triage-report.json> --answers <operator-answers.txt> [--operator <id>] [--entered-at <ms>]
 *   record-residue-acceptance.ts --print-report
 *
 * Answers file: one `problem_id: good enough|fix` per line (case-insensitive
 * answer, `#` comments, blank lines skipped). A last duplicate wins. Lines
 * that do not parse, name no reported problem, or answer a problem whose
 * current revision differs from the report stay open. Hard-break acceptances
 * are refused, and so is a `good enough` answer that cannot take effect:
 * one whose complaint's artifact bytes or attempt, evaluator or build
 * binding no longer matches. The refusal names the first failing check,
 * writes no acceptance and leaves the complaint's pending gate entry in
 * place. Exit 0 prints {recorded[], routed[], open[], refused[],
 * recheck_command} to stdout; exit 1 on usage, bad report schema, or
 * state-write failure.
 */

import * as fs from 'fs';
import { mutateHookStateStrict, readHookState, verificationGateKey } from '../../hooks/infrastructure/hook-state-core';
import type { GateAttempt, HookStateData, TriageAnswer, TriageProblem } from '../../hooks/infrastructure/hook-state-core';
import { applyAnswerToState, canonicalJson, problemBlocking, readResidueFreshness, readTriageProblems } from '../../hooks/infrastructure/residue-triage';
import { readEffectivePhaseSnapshot } from '../../hooks/infrastructure/phase-actor';

const USAGE = 'usage: record-residue-acceptance.ts --report <triage-report.json> --answers <operator-answers.txt> [--operator <id>] [--entered-at <ms>]';

interface ParsedAnswers {
  matched: Array<{ problemId: string; answer: TriageAnswer; words: string; line: number }>;
  open: string[];
}

function parseAnswers(content: string): ParsedAnswers {
  const latest = new Map<string, { answer: TriageAnswer; words: string; line: number }>();
  const open: string[] = [];
  content.split('\n').forEach((raw, index) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;
    const separator = line.indexOf(':');
    const problemId = separator < 0 ? '' : line.slice(0, separator).trim();
    const words = separator < 0 ? '' : line.slice(separator + 1).trim();
    const normalized = words.toLowerCase();
    if (problemId === '' || (normalized !== 'good enough' && normalized !== 'fix')) {
      open.push(`line:${index + 1}:${raw.trim()}`);
      return;
    }
    latest.set(problemId, { answer: normalized, words, line: index + 1 });
  });
  return {
    matched: [...latest.entries()].map(([problemId, entry]) => ({ problemId, ...entry })),
    open
  };
}

function readReport(reportPath: string): TriageProblem[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  } catch (error) {
    throw new Error(`report unreadable: ${reportPath} (${error instanceof Error ? error.message : String(error)})`);
  }
  if (!Array.isArray(parsed) || parsed.some((item) => typeof (item as TriageProblem)?.problem_id !== 'string')) {
    throw new Error(`report is not a triage problem array: ${reportPath}`);
  }
  return parsed as TriageProblem[];
}

function resolveEnteredAt(flag: string | null): number | null {
  if (flag !== null) {
    const parsed = Number(flag);
    if (!Number.isFinite(parsed)) throw new Error(`--entered-at must be a number: ${flag}`);
    return parsed;
  }
  const snapshot = readEffectivePhaseSnapshot();
  return snapshot.kind === 'snapshot' && typeof snapshot.snapshot.phaseEnteredAt === 'number'
    ? snapshot.snapshot.phaseEnteredAt
    : null;
}

// The recheck command closing the step the acceptances belong to: the
// exact-attempt selector when every recorded problem names the same live
// dispatch, else the bare step when the problems share one non-direct-mode
// phase, else null. --step names the phase, or the record's skill for
// direct-mode dispatches (stepOf in recheck-completion.ts).
function recheckCommand(recorded: string[]): string | null {
  if (recorded.length === 0) return null;
  const state: HookStateData = readHookState();
  const problems: Array<TriageProblem | undefined> = recorded.map((id) => state.triage_problems?.[id]);
  const phase: string | undefined = problems[0]?.phase;
  if (phase === undefined || problems.some((problem) => problem?.phase !== phase)) return null;
  const dispatches = new Set(problems.map((problem) => problem?.dispatch));
  const key = dispatches.size === 1 ? [...dispatches][0] : null;
  const record = typeof key === 'string' ? state.skill_dispatches?.[key] : undefined;
  const bound: GateAttempt | undefined = problems[0]?.bindings?.dispatch;
  const sameAttempt: boolean = problems.every((problem) =>
    canonicalJson(problem?.bindings?.dispatch ?? null) === canonicalJson(bound ?? null));
  const attempt: GateAttempt | undefined = sameAttempt
    ? bound ?? (record === undefined ? undefined : { session: record.session_id, window_key: record.window_key, opened_at: record.opened_at })
    : undefined;
  const step: string | undefined = phase === 'direct-mode' ? problems[0]?.skill ?? record?.skill : phase;
  if (attempt !== undefined && step !== undefined) {
    return 'bun .claude/hooks/scripts/recheck-completion.ts --step ' + step
      + ' --session ' + attempt.session + ' --window ' + attempt.window_key
      + ' --opened_at ' + attempt.opened_at;
  }
  return phase === 'direct-mode'
    ? null
    : 'bun .claude/hooks/scripts/recheck-completion.ts --step ' + phase;
}

function findingKeyFor(problem: TriageProblem): string | null {
  const prefix = 'checker:';
  if (problem.kind !== 'checker' || !problem.location.startsWith(prefix)) return null;
  const rest = problem.location.slice(prefix.length);
  const match = /^(.*):([0-9a-f]{16})$/.exec(rest);
  if (match) return verificationGateKey(match[1], match[2]);
  const separator = rest.lastIndexOf(':');
  if (separator < 0) return null;
  return verificationGateKey(rest.slice(0, separator), rest.slice(separator + 1));
}

function main(): void {
  const argv = process.argv.slice(2);
  if (argv.includes('--print-report')) {
    // The active report lists only blocking problems: accepted, retired and
    // replaced entries stay in state as history but leave the report.
    const state = readHookState();
    const fresh = readResidueFreshness();
    const blocking = readTriageProblems().filter((problem) => problemBlocking(state, problem, fresh));
    process.stdout.write(JSON.stringify(blocking, null, 2) + '\n');
    return;
  }
  const flag = (name: string): string | null => {
    const index = argv.indexOf(name);
    return index < 0 || index + 1 >= argv.length ? null : argv[index + 1];
  };
  const reportPath = flag('--report');
  const answersPath = flag('--answers');
  const operator = flag('--operator') ?? 'operator';
  if (reportPath === null || answersPath === null) {
    process.stderr.write(USAGE + '\n');
    process.exit(1);
  }
  let answersContent: string;
  try {
    answersContent = fs.readFileSync(answersPath, 'utf8');
  } catch (error) {
    process.stderr.write(`answers unreadable: ${answersPath} (${error instanceof Error ? error.message : String(error)})\n`);
    process.exit(1);
  }
  let report: TriageProblem[];
  let enteredAt: number | null;
  try {
    report = readReport(reportPath);
    enteredAt = resolveEnteredAt(flag('--entered-at'));
  } catch (error) {
    process.stderr.write((error as Error).message + '\n');
    process.exit(1);
  }
  const reported = new Map(report.map((problem) => [problem.problem_id, problem]));
  const parsed = parseAnswers(answersContent);
  const recorded: string[] = [];
  const routed: string[] = [];
  const open: string[] = [...parsed.open];
  const refused: Array<{ problem_id: string; reason: string }> = [];

  try {
    mutateHookStateStrict((state: HookStateData) => {
      for (const { problemId, answer, words } of parsed.matched) {
        const live = state.triage_problems?.[problemId];
        const pinned = reported.get(problemId);
        if (live === undefined || pinned === undefined) {
          open.push(problemId);
          continue;
        }
        if (live.evidence_revision !== pinned.evidence_revision
          || canonicalJson(live.bindings ?? null) !== canonicalJson(pinned.bindings ?? null)) {
          open.push(problemId);
          continue;
        }
        const result = applyAnswerToState(state, problemId, answer, words, operator, { phase: live.phase, enteredAt });
        if ('refused' in result && result.refused) {
          refused.push({ problem_id: problemId, reason: result.reason });
        } else if ('routed' in result && result.routed) {
          routed.push(problemId);
        } else {
          recorded.push(problemId);
          const key = findingKeyFor(live);
          if (key !== null) delete state.pending_verification_gates?.[key];
        }
      }
    });
  } catch (error) {
    process.stderr.write(`state write failed: ${(error as Error).message}\n`);
    process.exit(1);
  }
  process.stdout.write(JSON.stringify({ recorded, routed, open, refused, recheck_command: recheckCommand(recorded) }, null, 2) + '\n');
}

if (import.meta.main) {
  main();
}
