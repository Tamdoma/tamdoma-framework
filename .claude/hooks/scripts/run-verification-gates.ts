#!/usr/bin/env bun
/**
 * RUN VERIFICATION GATES - worker-run gate executor
 *
 * Usage: bun .claude/hooks/scripts/run-verification-gates.ts --handoff <path>
 *          bun .claude/hooks/scripts/run-verification-gates.ts --step <name>
 *            --session <session_id> --window <window_key> --opened_at <ms>
 *
 * Executes a skill's applicable verification gates through the shared
 * executor, stamping every GateRun with one attempt identity triple so the
 * completing dispatch consumes only its own attempt's evidence. Gates
 * already holding a current passed record bound to the attempt are skipped; each
 * finished gate records immediately, so a killed run resumes on the
 * unrecorded remainder.
 *
 * Form 1 resolves the live skill_dispatches record at the handoff path: no
 * record refuses, a claimed record refuses naming the recheck replay. Form
 * 2 requires no live record: it is the retained selector recordless,
 * claimed and direct completions name for recovery. The skill resolves
 * from --step (the skill name for direct work), the handoff parsed at
 * --window binds gate args, and the run stamps the selector args verbatim.
 *
 * Exit: 0 when every applicable gate holds a fresh attempt-bound passed
 * record or no enabled blocking gate binds the dispatch; 1 on refusal,
 * applicability error, executor error, gates still unrecorded, or a current
 * failed record (each failed gate's id and stored output is printed); 2 on
 * malformed args. Never takes the session lease.
 */

import * as fs from 'fs';
import * as path from 'path';
import { normalizeRepoRelative } from '../infrastructure/paths';
import { parseHandoffFile } from '../infrastructure/handoff';
import { getSkillByName } from '../infrastructure/skill-registry';
import {
  readHookState,
  replayCommand,
  resolveDispatchByWindowKey
} from '../infrastructure/hook-state';
import type { GateAttempt, GateRun, SkillDispatch } from '../infrastructure/hook-state';
import {
  executeVerificationGates,
  gateBindingMatches,
  gateRunCurrent,
  resolveGateApplicability
} from '../infrastructure/verification-gates';
import type { ParsedHandoff } from '../types';

const USAGE = 'usage: run-verification-gates.ts --handoff <path>' +
  ' | --step <name> --session <session_id> --window <window_key> --opened_at <ms>';

interface SelectorArgs {
  step: string;
  session: string;
  window: string;
  opened_at: number;
}

type CliArgs = { handoff: string } | { selector: SelectorArgs };

function parseArgs(argv: string[]): CliArgs | null {
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg !== '--handoff' && arg !== '--step' && arg !== '--session'
      && arg !== '--window' && arg !== '--opened_at') {
      return null;
    }
    const value = argv[++i];
    if (value === undefined || value.startsWith('--')) return null;
    flags[arg.slice(2)] = value;
  }
  const names = Object.keys(flags);
  if (names.length === 1 && flags.handoff !== undefined && flags.handoff !== '') {
    return { handoff: flags.handoff };
  }
  if (names.length === 4 && flags.step !== undefined && flags.step !== ''
    && flags.session !== undefined && flags.window !== undefined && flags.window !== '') {
    const openedAt = Number(flags.opened_at);
    if (!Number.isFinite(openedAt)) return null;
    return {
      selector: {
        step: flags.step,
        session: flags.session,
        window: flags.window,
        opened_at: openedAt
      }
    };
  }
  return null;
}

// The phase gate work binds to, mirroring the completer: the handoff's own
// phase, or 'direct-mode' for recordless and direct dispatches.
function phaseOf(handoff: ParsedHandoff | null): string {
  return typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode';
}

// The skill a selector step resolves to: the step itself for direct skills,
// the handoff's skill for blueprint-phase steps, else the live record's.
function skillFor(step: string, handoff: ParsedHandoff | null, record: SkillDispatch | null): string {
  if (getSkillByName(step) !== null) return step;
  if (typeof handoff?.skill === 'string' && handoff.skill !== '') return handoff.skill;
  return record?.skill ?? step;
}

interface GateTarget {
  skillName: string;
  handoff: ParsedHandoff | null;
  phase: string;
  attempt: GateAttempt;
  dispatch?: SkillDispatch;
}

// Inspect the attempt records for each applicable enabled blocking gate.
function gateRecordStatus(target: GateTarget): { error: string } | {
  missing: string[];
  failed: { gateId: string; output: string }[];
  hasApplicableGates: boolean;
  dispatchRoute: { route: string } | null;
  registry: boolean;
} {
  const skill = getSkillByName(target.skillName);
  if (skill === null) return { error: 'unknown skill ' + target.skillName };
  const applicability = resolveGateApplicability(skill, target.skillName, target.handoff, target.phase);
  if (!applicability.ok) return { error: applicability.detail };
  const runs = Object.values(readHookState(true).gate_runs ?? {});
  const applicable = applicability.gates
    .filter((gate) => gate.enabled !== false && gate.blocking === true
      && gateBindingMatches(gate, target.phase, applicability.dispatchRoute));
  const missing: string[] = [];
  const failed: { gateId: string; output: string }[] = [];
  for (const gate of applicable) {
    if (typeof gate.id !== 'string') continue;
    const current = runs.filter((run: GateRun) =>
      run.skill.toLowerCase() === target.skillName.toLowerCase()
      && run.gateId === gate.id && run.phase === target.phase
      && gateRunCurrent(run, target.attempt));
    if (current.length === 0) {
      missing.push(gate.id);
      continue;
    }
    const failedRun = current.find((run: GateRun) => run.outcome?.kind === 'failed');
    if (failedRun !== undefined && failedRun.outcome?.kind === 'failed') {
      failed.push({ gateId: gate.id, output: failedRun.outcome.output });
    }
  }
  return {
    missing,
    failed,
    hasApplicableGates: applicable.length > 0,
    dispatchRoute: applicability.dispatchRoute,
    registry: fs.existsSync(path.join(path.dirname(skill.path), 'verification-gates.json'))
  };
}

function main(): number {
  const args = parseArgs(process.argv.slice(2));
  if (args === null) {
    console.error(USAGE);
    return 2;
  }

  let target: GateTarget;
  if ('handoff' in args) {
    const record = resolveDispatchByWindowKey(normalizeRepoRelative(args.handoff));
    if (record === null) {
      console.log('run-verification-gates: refused: no live dispatch record for ' + args.handoff);
      return 1;
    }
    if (record.claimed_at !== undefined) {
      console.log('run-verification-gates: refused: record already claimed; recheck with ' + replayCommand(record));
      return 1;
    }
    const handoff = record.handoff_path === '' ? null : parseHandoffFile(record.handoff_path)?.handoff ?? null;
    target = {
      skillName: record.skill,
      dispatch: record,
      handoff,
      phase: phaseOf(handoff),
      attempt: { session: record.session_id, window_key: record.window_key, opened_at: record.opened_at }
    };
  } else {
    const { selector } = args;
    const windowKey = normalizeRepoRelative(selector.window);
    const record = resolveDispatchByWindowKey(windowKey);
    const handoff = parseHandoffFile(selector.window)?.handoff ?? null;
    target = {
      skillName: skillFor(selector.step, handoff, record),
      handoff,
      phase: phaseOf(handoff),
      attempt: { session: selector.session, window_key: windowKey, opened_at: selector.opened_at }
    };
  }

  const result = executeVerificationGates({
    skillName: target.skillName,
    handoff: target.handoff,
    phase: target.phase,
    attempt: target.attempt,
    dispatch: target.dispatch
  });
  if (result.error !== null) {
    console.log('run-verification-gates: error: ' + result.error);
    return 1;
  }
  const check = gateRecordStatus(target);
  if ('error' in check) {
    console.log('run-verification-gates: error: ' + check.error);
    return 1;
  }
  if (check.missing.length > 0) {
    console.log('run-verification-gates: gates still unrecorded for this attempt: ' + check.missing.join(', '));
    return 1;
  }
  if (check.failed.length > 0) {
    for (const gate of check.failed) {
      console.log('run-verification-gates: failed gates: ' + gate.gateId + ': ' + gate.output);
    }
    return 1;
  }
  // A gateless dispatch stays exit 0 with a diagnostic naming what did not bind.
  if (!check.hasApplicableGates) {
    const line = !check.registry
      ? 'no gate registry for ' + target.skillName + '; nothing verified by this run'
      : check.dispatchRoute !== null
        ? 'no gate binds route ' + check.dispatchRoute.route + ' for ' + target.skillName + '; nothing verified by this run'
        : 'no gate binds phase ' + target.phase + ' for ' + target.skillName + '; nothing verified by this run';
    console.log('run-verification-gates: ' + line);
    return 0;
  }
  console.log('run-verification-gates: ' + target.skillName + ' gates recorded for attempt '
    + target.attempt.session + '/' + target.attempt.opened_at
    + (result.ran.length > 0 ? '; executed: ' + result.ran.join(', ') : ''));
  return 0;
}

if (import.meta.main) {
  process.exit(main());
}
