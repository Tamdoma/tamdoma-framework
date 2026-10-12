#!/usr/bin/env bun
/**
 * RECHECK COMPLETION - finish a failed or cut-off dispatch completion
 *
 * Usage: bun .claude/hooks/scripts/recheck-completion.ts --step <name>
 *
 * Replays the matching skill_dispatches record through the shared completer
 * (completeDispatch with recheck: true): the original claim stands, no new
 * effort evidence is appended, and progression runs unscoped under this
 * process's lease lock. A worker is never re-run and advance-phase is never
 * touched.
 *
 * Step resolution: a record whose parsed handoff carries a phase matches on
 * handoff.phase; every other (direct-mode) record matches on dispatch.skill.
 *
 * Refusals (exit 1, state unchanged): no claimed record names the step
 * (unknown step); completion_outcome is 'passed'; the claim is younger than
 * RECHECK_CLAIM_LIVE_MS with no completed_at (still running); a blueprint
 * record completed without an outcome stamp whose workspace phase already
 * moved on (already passed). Eligible for replay: completed_at with a
 * 'blocked' stamp, a stale uncompleted claim, or completed_at with no stamp
 * whose phase never left (the pre-stamp writer).
 *
 * Exit codes: 0 the phase moved on (direct-mode: the record passed), 1 a
 * refusal or a still-blocked phase after replay, 2 usage error.
 */

import { parseHandoffFile } from '../infrastructure/handoff';
import { mutateHookStateStrict, readHookState } from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { readEffectivePhaseSnapshot } from '../infrastructure/phase-actor';
import { withLeaseLock } from '../infrastructure/session-lease';
import { completeDispatch } from '../posttool/skill-completion';
import type { ParsedHandoff } from '../types';

const RECHECK_CLAIM_LIVE_MS = 5 * 60 * 1000;

interface Match {
  dispatch: SkillDispatch;
  handoff: ParsedHandoff | null;
  // Blueprint records carry the handoff's phase; direct-mode records keep
  // phase null and matched on the skill name.
  phase: string | null;
}

// Workspace state.md phase; null when the snapshot is missing or unparsable.
function workspacePhase(): string | null {
  const result = readEffectivePhaseSnapshot();
  return result.kind === 'snapshot' ? result.snapshot.phase : null;
}

function parseStepArg(argv: string[]): string | null {
  return argv.length === 2 && argv[0] === '--step' && argv[1] !== '' ? argv[1] : null;
}

// Most recently claimed record naming the step; unclaimed records count as
// no record at all (an open dispatch is the completer's claim to win, not a
// recheck target).
function matchingRecord(step: string): Match | null {
  const matches: Match[] = [];
  for (const dispatch of Object.values(readHookState(true).skill_dispatches ?? {})) {
    const handoff = parseHandoffFile(dispatch.handoff_path)?.handoff ?? null;
    const phase = typeof handoff?.phase === 'string' && handoff.phase !== '' ? handoff.phase : null;
    if (phase !== null ? phase === step : dispatch.skill === step) {
      matches.push({ dispatch, handoff, phase });
    }
  }
  const claimed = matches
    .filter((match) => match.dispatch.claimed_at !== undefined)
    .sort((a, b) => (b.dispatch.claimed_at ?? 0) - (a.dispatch.claimed_at ?? 0));
  return claimed[0] ?? null;
}

type Eligibility = { eligible: true } | { eligible: false; reason: string };

function eligibility(match: Match, phaseNow: string | null): Eligibility {
  const { dispatch, phase } = match;
  if (dispatch.completion_outcome === 'passed') {
    return { eligible: false, reason: 'completion already passed' };
  }
  if (dispatch.completed_at === undefined) {
    // claimed_at is set (matchingRecord filtered): a fresh claim means the
    // original completion may still be running; a stale claim was cut off.
    return Date.now() - (dispatch.claimed_at as number) < RECHECK_CLAIM_LIVE_MS
      ? { eligible: false, reason: 'completion still running' }
      : { eligible: true };
  }
  if (dispatch.completion_outcome === 'blocked') {
    return { eligible: true };
  }
  // completed_at with no outcome stamp is the pre-stamp writer: a blueprint
  // record whose phase already moved on finished; one still on its phase
  // died mid-completion and replays.
  if (phase !== null && phaseNow !== phase) {
    return { eligible: false, reason: 'completion already passed' };
  }
  return { eligible: true };
}

// The record after the replay, matched by identity fields rather than the
// state-map key.
function refreshedRecord(dispatch: SkillDispatch): SkillDispatch | undefined {
  return Object.values(readHookState(true).skill_dispatches ?? {})
    .find((record) => record.window_key === dispatch.window_key && record.opened_at === dispatch.opened_at);
}

// A successful replay can advance the phase, and the progression deletes the
// departed phase's dispatch records inside the same state write. The recheck
// is a re-entry of that record, not a new dispatch: put the record back so
// the original claim still stands for later inspection. A surviving record
// is never overwritten.
function restoreReplayedRecord(dispatch: SkillDispatch): void {
  mutateHookStateStrict((state) => {
    const stillLive = Object.values(state.skill_dispatches ?? {})
      .some((record) => record.window_key === dispatch.window_key && record.opened_at === dispatch.opened_at);
    if (stillLive) return;
    const attempt = state.attempt_records?.[`${dispatch.window_key}:${dispatch.opened_at}`];
    state.skill_dispatches = state.skill_dispatches ?? {};
    state.skill_dispatches[dispatch.window_key] = {
      ...dispatch,
      completed_at: attempt?.completed_at ?? dispatch.completed_at,
      failure_evidence: attempt?.failure_evidence ?? dispatch.failure_evidence
    };
  });
}

function main(): number {
  const step = parseStepArg(process.argv.slice(2));
  if (step === null) {
    console.error('usage: recheck-completion.ts --step <name>');
    return 2;
  }

  const match = matchingRecord(step);
  if (match === null) {
    console.log(`recheck-completion: unknown step '${step}'`);
    return 1;
  }
  const gate = eligibility(match, workspacePhase());
  if (!gate.eligible) {
    console.log(`recheck-completion: ${gate.reason} (step '${step}')`);
    return 1;
  }

  const { dispatch, handoff, phase } = match;
  withLeaseLock(null, (held) => {
    completeDispatch(dispatch, {
      skillName: dispatch.skill,
      argsPath: dispatch.window_key,
      handoff,
      opened_at: dispatch.opened_at,
      recheck: true
    }, held);
    restoreReplayedRecord(dispatch);
  });

  const finished = phase !== null
    ? workspacePhase() !== phase
    : refreshedRecord(dispatch)?.completion_outcome === 'passed';
  if (finished) {
    console.log(`recheck-completion: step '${step}' completed`);
    return 0;
  }
  const evidence = refreshedRecord(dispatch)?.failure_evidence;
  console.log(`recheck-completion: completion still blocked for step '${step}'${typeof evidence === 'string' && evidence !== '' ? ': ' + evidence : ''}`);
  return 1;
}

if (import.meta.main) {
  process.exit(main());
}
