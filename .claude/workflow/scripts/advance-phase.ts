#!/usr/bin/env bun
/**
 * advance-phase.ts - checked close for the phase categories the hook cannot
 * finish: parallelizable execution phases close on --manifest coverage, and
 * repairs_with gates close on --gate-handoff acceptance evidence.
 *
 *   advance-phase.ts --from <phase> [--manifest <path>] [--gate-handoff <path>]
 *
 * Exit 0 on advance, cohort-wait, or the just-left no-op; exit 1 naming the
 * refused reason; exit 2 on usage. Evidence is hook state, the handoff files
 * admitted records name, the passed manifest plus unit outputs, and the gate
 * run's repairs file: no directory scan, no log reparse, no session identity.
 */

import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';
import {
  advanceFromChecked,
  applyPendingCheckpointToStateContent,
  armManualCheckpointGate,
  deleteBlueprintPhaseRecords,
  withProgression
} from '../../hooks/infrastructure/hook-state';
import type {
  HookStateData,
  ProgressionOutcome,
  SkillDispatch
} from '../../hooks/infrastructure/hook-state';
import { parseHandoffFile } from '../../hooks/infrastructure/handoff';
import { normalizeRepoRelative, repoRoot, resolveRepoPathField } from '../../hooks/infrastructure/paths';
import { commitStepOutputs, resolveStepOutputs } from '../../hooks/infrastructure/step-commit';
import {
  computePhaseSlots,
  formatInvalidSelection,
  getSlotForPhaseIndex,
  parseEffectivePhases
} from '../../hooks/infrastructure/phase-actor';
import type {
  ParsedPhase,
  WorkspaceStateSnapshot
} from '../../hooks/infrastructure/phase-actor';
import type { ParsedHandoff } from '../../hooks/types';
import { withLeaseLock } from '../../hooks/infrastructure/session-lease';
import { parseRepairsEnvelope } from '../../skills/_shared/scripts/repairs-envelope';

const USAGE =
  'usage: advance-phase.ts --from <phase> [--manifest <path>] [--gate-handoff <path>]';

type AdvanceDecision =
  | { status: 'advanced'; from: string; to: string; blueprint: string; skill: string; commitIndex: number; commitTotal: number; commitOutputs: string[]; commitKey: string }
  | { status: 'already-left'; from: string; current: string }
  | { status: 'cohort-waiting'; from: string; waitingOn: string[] }
  | { status: 'refused'; message: string };

interface CliArgs {
  from: string;
  manifest: string | null;
  gateHandoff: string | null;
}

interface PhaseRecord {
  key: string;
  record: SkillDispatch;
  handoff: ParsedHandoff;
}

function parseArgs(argv: string[]): CliArgs {
  let from: string | null = null;
  let manifest: string | null = null;
  let gateHandoff: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--from') {
      from = argv[++i] ?? null;
    } else if (arg === '--manifest') {
      manifest = argv[++i] ?? null;
    } else if (arg === '--gate-handoff') {
      gateHandoff = argv[++i] ?? null;
    } else {
      throw new Error(USAGE);
    }
  }
  if (!from) {
    throw new Error(USAGE);
  }
  return { from, manifest, gateHandoff };
}

// Admitted dispatch records whose handoff is blueprint-mode for this
// blueprint and phase; the handoff file a record names is the evidence.
function blueprintPhaseRecords(
  state: HookStateData,
  blueprint: string,
  phase: string
): PhaseRecord[] {
  const records: PhaseRecord[] = [];
  for (const [key, record] of Object.entries(state.skill_dispatches ?? {})) {
    const parsed = parseHandoffFile(record.handoff_path);
    const handoff = parsed ? parsed.handoff : null;
    if (
      handoff &&
      handoff.mode === 'blueprint' &&
      handoff.blueprint === blueprint &&
      handoff.phase === phase
    ) {
      records.push({ key, record, handoff });
    }
  }
  return records;
}

function handoffPhase(handoffPath: string): { blueprint: string; phase: string } | null {
  const handoff = parseHandoffFile(handoffPath)?.handoff ?? null;
  if (
    handoff === null ||
    handoff.mode !== 'blueprint' ||
    typeof handoff.blueprint !== 'string' ||
    typeof handoff.phase !== 'string'
  ) {
    return null;
  }
  return { blueprint: handoff.blueprint, phase: handoff.phase };
}

// Unit list of a handoff: work.items[].unit_id, falling back to a bare
// unit_id (top-level, then inputs) where a fixture shape differs.
export function handoffUnitIds(handoff: ParsedHandoff): string[] {
  const work = handoff.work;
  if (work && typeof work === 'object' && !Array.isArray(work)) {
    const items = (work as Record<string, unknown>).items;
    if (Array.isArray(items)) {
      const ids = items.flatMap((item): string[] => {
        const unitId =
          item && typeof item === 'object'
            ? (item as Record<string, unknown>).unit_id
            : undefined;
        return typeof unitId === 'string' && unitId !== '' ? [unitId] : [];
      });
      if (ids.length > 0) {
        return ids;
      }
    }
  }
  const topLevel = handoff.unit_id;
  if (typeof topLevel === 'string' && topLevel !== '') {
    return [topLevel];
  }
  const inputUnit = handoff.inputs?.unit_id;
  return typeof inputUnit === 'string' && inputUnit !== '' ? [inputUnit] : [];
}

// A record whose inputs.manifest_path parses as a repairs envelope is a
// repair record (batch-lane repair writes manifestRel to the repairs file)
// and adds no generation inventory.
function isRepairRecord(handoff: ParsedHandoff): boolean {
  const manifestPath = handoff.inputs?.manifest_path;
  if (typeof manifestPath !== 'string' || manifestPath === '') {
    return false;
  }
  try {
    parseRepairsEnvelope(resolveRepoPathField(manifestPath));
    return true;
  } catch {
    return false;
  }
}

// batch-lane.ts resolveOutdir: '' resolves to the manifest directory, a
// leading '/' resolves repo-root-relative, anything else is manifest-dir
// relative.
function resolveManifestOutdir(manifest: Record<string, unknown>, manifestDir: string): string {
  const outputDir = manifest.output_dir;
  if (typeof outputDir !== 'string' || outputDir === '') {
    return manifestDir;
  }
  if (outputDir.startsWith('/')) {
    return path.join(repoRoot(), outputDir.replace(/^\/+/, ''));
  }
  return path.join(manifestDir, outputDir);
}

// The batch-lane.ts sync file-presence rule: a unit is complete only when it
// carries a path and that file exists under the manifest output dir.
function manifestMissingUnits(manifestArg: string): { missing: string[] } | { error: string } {
  const manifestAbs = resolveRepoPathField(manifestArg);
  let manifest: Record<string, unknown>;
  try {
    const parsed: unknown = loadYaml(fs.readFileSync(manifestAbs, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { error: `manifest is not a mapping: ${manifestArg}` };
    }
    manifest = parsed as Record<string, unknown>;
  } catch (error) {
    return { error: `manifest unreadable: ${manifestArg} (${error instanceof Error ? error.message : String(error)})` };
  }
  const units = Array.isArray(manifest.units) ? (manifest.units as Record<string, unknown>[]) : [];
  const outdirAbs = resolveManifestOutdir(manifest, path.dirname(manifestAbs));
  const missing = units
    .filter((unit) => {
      const unitPath = unit.path;
      return !(typeof unitPath === 'string' && unitPath !== '' && fs.existsSync(path.join(outdirAbs, unitPath)));
    })
    .map((unit) => (typeof unit.unit_id === 'string' && unit.unit_id !== '' ? unit.unit_id : '<unnamed>'));
  return { missing };
}

// Repo-relative unit output paths of a passed manifest: each unit's `path`
// resolved under the manifest outdir, per the sync coverage rule.
function manifestUnitOutputPaths(manifestArg: string): string[] {
  const manifestAbs = resolveRepoPathField(manifestArg);
  const parsed: unknown = loadYaml(fs.readFileSync(manifestAbs, 'utf8'));
  const manifest = (parsed && typeof parsed === 'object' && !Array.isArray(parsed)
    ? parsed
    : {}) as Record<string, unknown>;
  const units = Array.isArray(manifest.units) ? (manifest.units as Record<string, unknown>[]) : [];
  const outdirAbs = resolveManifestOutdir(manifest, path.dirname(manifestAbs));
  return units
    .filter((unit): unit is Record<string, unknown> & { path: string } => typeof unit.path === 'string' && unit.path !== '')
    .map((unit) => normalizeRepoRelative(path.relative(repoRoot(), path.join(outdirAbs, unit.path))))
    .filter((rel) => rel !== '');
}

// Manifest rule (criterion 3): the passed path must equal inputs.manifest_path
// of at least one admitted record opened after phase_entered_at, no generation
// record may name a different manifest, coverage must hold per the sync rule,
// no record for the phase may be unfinished, and every failure-marked record
// must be superseded by a later-opened, completed, failure-free record.
function checkManifestRule(
  manifestArg: string,
  from: string,
  records: PhaseRecord[],
  enteredAt: number
): string | null {
  const manifestAbs = resolveRepoPathField(manifestArg);
  const admitted = records.filter((entry) => entry.record.opened_at > enteredAt);
  const generation = admitted.filter((entry) => !isRepairRecord(entry.handoff));
  const recordManifest = (entry: PhaseRecord): string | null => {
    const value = entry.handoff.inputs?.manifest_path;
    return typeof value === 'string' && value !== '' ? resolveRepoPathField(value) : null;
  };
  if (!generation.some((entry) => recordManifest(entry) === manifestAbs)) {
    return `--manifest ${manifestArg} matches no admitted record's inputs.manifest_path for phase ${from}`;
  }
  const different = generation.filter((entry) => {
    const value = recordManifest(entry);
    return value !== null && value !== manifestAbs;
  });
  if (different.length > 0) {
    return `record ${different[0].key} names manifest ${different[0].handoff.inputs?.manifest_path}, not ${manifestArg}`;
  }
  const coverage = manifestMissingUnits(manifestArg);
  if ('error' in coverage) {
    return coverage.error;
  }
  if (coverage.missing.length > 0) {
    return `manifest coverage incomplete for phase ${from}: missing unit outputs: ${coverage.missing.join(', ')}`;
  }
  const unfinished = records.filter((entry) => entry.record.completed_at === undefined);
  if (unfinished.length > 0) {
    return `unfinished dispatch records for phase ${from}: ${unfinished.map((entry) => entry.key).join(', ')}`;
  }
  for (const failed of records.filter((entry) => entry.record.failure_evidence !== undefined)) {
    const supersedingUnits = new Set(
      records
        .filter(
          (entry) =>
            entry.record.opened_at > failed.record.opened_at &&
            entry.record.completed_at !== undefined &&
            entry.record.failure_evidence === undefined
        )
        .flatMap((entry) => handoffUnitIds(entry.handoff))
    );
    const uncovered = handoffUnitIds(failed.handoff).filter((id) => !supersedingUnits.has(id));
    if (uncovered.length > 0) {
      return `failed record ${failed.key} is not superseded for phase ${from}: uncovered units: ${uncovered.join(', ')}`;
    }
  }
  return null;
}

// Candidate directories for the gate run's repairs.json, resolved from the
// gate handoff's declared outputs per the per-gate directory rule:
// outputs.report_dir, the phase handoff's deliverable dir's _variant-review,
// the minted run dir (<deliverable_dir>/<phase>-<date>-<n>, newest first),
// and dirname(outputs.log_path).
function repairsFileCandidates(handoff: ParsedHandoff): string[] {
  const candidates: string[] = [];
  const pushDir = (dir: string | null): void => {
    if (dir !== null && !candidates.includes(dir)) {
      candidates.push(dir);
    }
  };
  const outputs: Record<string, unknown> = (handoff.outputs ?? {}) as unknown as Record<string, unknown>;
  pushDir(typeof outputs.report_dir === 'string' && outputs.report_dir !== ''
    ? resolveRepoPathField(outputs.report_dir)
    : null);
  pushDir(typeof outputs.run_dir === 'string' && outputs.run_dir !== ''
    ? resolveRepoPathField(outputs.run_dir)
    : null);
  const phaseHandoffPath = handoff.inputs?.phase_handoff_path;
  const phaseOutputs: Record<string, unknown> | null = typeof phaseHandoffPath === 'string'
    ? ((parseHandoffFile(phaseHandoffPath)?.handoff.outputs ?? null) as unknown as Record<string, unknown> | null)
    : null;
  const variantBase = phaseOutputs
    ? (typeof phaseOutputs.variants_dir === 'string' && phaseOutputs.variants_dir !== ''
        ? phaseOutputs.variants_dir
        : typeof phaseOutputs.deliverable_dir === 'string' && phaseOutputs.deliverable_dir !== ''
          ? phaseOutputs.deliverable_dir
          : null)
    : null;
  pushDir(variantBase === null ? null : path.join(resolveRepoPathField(variantBase), '_variant-review'));
  const deliverableDir = typeof outputs.deliverable_dir === 'string' && outputs.deliverable_dir !== ''
    ? resolveRepoPathField(outputs.deliverable_dir)
    : null;
  pushDir(deliverableDir === null ? null : path.join(deliverableDir, '_variant-review'));
  if (deliverableDir !== null && fs.existsSync(deliverableDir)) {
    const runDirs = fs.readdirSync(deliverableDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name.startsWith(`${handoff.phase}-`))
      .map((entry) => entry.name)
      .sort()
      .reverse();
    for (const runDir of runDirs) {
      pushDir(path.join(deliverableDir, runDir));
    }
  }
  pushDir(deliverableDir);
  const logPath = outputs.log_path;
  pushDir(typeof logPath === 'string' && logPath !== ''
    ? path.dirname(resolveRepoPathField(logPath))
    : null);
  return candidates;
}

// Gate rule (criterion 4): --gate-handoff must be the latest-opened admitted
// record for this blueprint and phase, opened after phase_entered_at,
// completed, without failure_evidence, and its repairs file must parse via
// parseRepairsEnvelope with gate_handoff_id equal to the handoff id and
// repairs: [].
function checkGateRule(
  gateArg: string,
  from: string,
  records: PhaseRecord[],
  enteredAt: number
): string | null {
  const gateAbs = resolveRepoPathField(gateArg);
  const latest = records.reduce<PhaseRecord | null>(
    (best, entry) => (best === null || entry.record.opened_at > best.record.opened_at ? entry : best),
    null
  );
  if (latest === null) {
    return `no admitted dispatch record for phase ${from}`;
  }
  if (resolveRepoPathField(latest.record.handoff_path) !== gateAbs) {
    return `--gate-handoff ${gateArg} is not the latest-opened record for phase ${from} (latest is ${latest.record.handoff_path})`;
  }
  if (latest.record.opened_at <= enteredAt) {
    return `gate record ${latest.record.handoff_path} opened at ${latest.record.opened_at}, not after phase_entered_at ${enteredAt}`;
  }
  if (latest.record.completed_at === undefined) {
    return `gate record ${latest.record.handoff_path} is unfinished`;
  }
  if (latest.record.failure_evidence !== undefined) {
    return `gate record ${latest.record.handoff_path} carries failure_evidence`;
  }
  let found: { path: string; envelope: import('../../skills/_shared/scripts/repairs-envelope').RepairsEnvelope } | null = null;
  const tried: string[] = [];
  for (const dir of repairsFileCandidates(latest.handoff)) {
    const candidate = path.join(dir, 'repairs.json');
    if (!fs.existsSync(candidate)) {
      continue;
    }
    tried.push(candidate);
    try {
      const { envelope } = parseRepairsEnvelope(candidate);
      if (envelope.gate_handoff_id === latest.handoff.id) {
        found = { path: candidate, envelope };
        break;
      }
    } catch {
      // A repairs file that cannot parse is not this run's acceptance record.
    }
  }
  if (found === null) {
    return `no repairs.json bound to gate handoff ${latest.handoff.id} for phase ${from}${tried.length > 0 ? ` (tried: ${tried.join(', ')})` : ''}`;
  }
  if (found.envelope.repairs.length > 0) {
    return `gate ${from} did not accept: ${found.path} lists ${found.envelope.repairs.length} repair unit(s)`;
  }
  return null;
}

// Pending-signal refusals for the closing categories (criterion 5), each named.
function pendingRefusals(state: HookStateData, from: string): string[] {
  const names: string[] = [];
  if (state.pending_halt) {
    names.push(`pending_halt (skill ${state.pending_halt.skill}: ${state.pending_halt.reason})`);
  }
  if (state.pending_verification_gate && state.pending_verification_gate.phase === from) {
    names.push(`pending_verification_gate ${state.pending_verification_gate.gateId} for phase ${from}`);
  }
  for (const [key, failure] of Object.entries(state.effort_failures ?? {})) {
    if (failure.phase === from) {
      names.push(`effort_failures ${key} (${failure.record_id}) for phase ${from}`);
    }
  }
  for (const [key, deferred] of Object.entries(state.deferred_progressions ?? {})) {
    if (deferred.handoff_path === null) {
      continue;
    }
    const phase = handoffPhase(deferred.handoff_path);
    if (phase !== null && phase.phase === from) {
      names.push(`deferred_progressions ${key} for phase ${from}`);
    }
  }
  return names;
}

function decide(
  args: CliArgs,
  state: HookStateData,
  snapshot: WorkspaceStateSnapshot,
  content: string
): ProgressionOutcome<AdvanceDecision> {
  const refuse = (message: string): ProgressionOutcome<AdvanceDecision> => ({
    result: { status: 'refused', message },
    write: null
  });

  const resolution = parseEffectivePhases(snapshot);
  if (resolution.status === 'invalid-selection') {
    return refuse(formatInvalidSelection(resolution));
  }
  if (resolution.status === 'unavailable') {
    return refuse(`no active blueprint phase sequence (${resolution.reason})`);
  }
  const phases = resolution.phases;
  const blueprint = resolution.blueprint;

  const advancement = advanceFromChecked(args.from, phases, snapshot, content);
  if (advancement.status === 'missing-entry-time') {
    return refuse(advancement.message);
  }

  const slots = computePhaseSlots(phases);
  const currentSlot = snapshot.currentPhaseIndex === null
    ? null
    : getSlotForPhaseIndex(slots, snapshot.currentPhaseIndex);
  if (advancement.status !== 'advanced' || !advancement.write) {
    if (currentSlot === null || !snapshot.phase) {
      return refuse(`phase ${args.from} is not current: no current phase in ${snapshot.path}`);
    }
    const fromSlot = slots.find((slot) => slot.phases.some((phase) => phase.name === args.from)) ?? null;
    if (fromSlot !== null && fromSlot.index === currentSlot.index - 1) {
      return {
        result: { status: 'already-left', from: args.from, current: snapshot.phase },
        write: null
      };
    }
    return refuse(`phase ${args.from} is not current: current phase is ${snapshot.phase}`);
  }

  const fromPhase = currentSlot!.phases.find((phase) => phase.name === args.from) as ParsedPhase;
  const enteredAt = snapshot.phaseEnteredAt as number;

  if (fromPhase.checkpoint) {
    return refuse(`phase ${args.from} is a checkpoint phase: it advances on the operator approval path (checkpoint approve), not advance-phase.ts`);
  }

  const needsManifest = fromPhase.parallelizable === true;
  const needsGate = fromPhase.repairs_with !== undefined;
  if (needsGate && args.gateHandoff === null) {
    return refuse(`phase ${args.from} repairs with ${fromPhase.repairs_with}: pass --gate-handoff <path>`);
  }
  if (needsGate && needsManifest && args.manifest === null) {
    return refuse(`phase ${args.from} is also parallelizable: pass --manifest <path>`);
  }
  if (!needsGate && needsManifest && args.manifest === null) {
    return refuse(`phase ${args.from} is parallelizable: pass --manifest <path>`);
  }
  if (!needsGate && !needsManifest) {
    return refuse('this phase advances from its completion');
  }

  const pending = pendingRefusals(state, args.from);
  if (pending.length > 0) {
    return refuse(`phase ${args.from} close refused: ${pending.join('; ')}`);
  }

  const records = blueprintPhaseRecords(state, blueprint, args.from);
  if (args.manifest !== null) {
    const refusal = checkManifestRule(args.manifest, args.from, records, enteredAt);
    if (refusal !== null) {
      return refuse(refusal);
    }
  }
  if (args.gateHandoff !== null) {
    const refusal = checkGateRule(args.gateHandoff, args.from, records, enteredAt);
    if (refusal !== null) {
      return refuse(refusal);
    }
  }

  if (currentSlot!.phases.length > 1) {
    const tracker = !state.cohort_tracker || state.cohort_tracker.slotIndex !== currentSlot!.index
      ? {
          slotIndex: currentSlot!.index,
          phases: currentSlot!.phases.map((phase) => phase.name),
          completed: [] as string[],
          blueprint,
          set_at: Date.now()
        }
      : state.cohort_tracker;
    state.cohort_tracker = tracker;
    if (!tracker.phases.includes(args.from)) {
      return refuse(`phase ${args.from} is not a member of cohort slot ${currentSlot!.index}`);
    }
    if (!tracker.completed.includes(args.from)) {
      tracker.completed.push(args.from);
    }
    if (tracker.completed.length < tracker.phases.length) {
      return {
        result: {
          status: 'cohort-waiting',
          from: args.from,
          waitingOn: tracker.phases.filter((name) => !tracker.completed.includes(name))
        },
        write: null
      };
    }
    delete state.cohort_tracker;
  }

  if (advancement.to !== 'completed') {
    for (const departed of currentSlot!.phases) {
      deleteBlueprintPhaseRecords(state, blueprint, departed.name);
    }
  }

  // Commit context for the closing phase, captured before the write applies.
  // Manifest closes commit their unit files (manifest paths resolved under
  // the manifest outdir); gate closes commit the gate handoff's declared
  // outputs.
  const commitOutputs: string[] = [];
  if (args.manifest !== null) {
    commitOutputs.push(...manifestUnitOutputPaths(args.manifest));
  }
  if (args.gateHandoff !== null) {
    const gateHandoff = parseHandoffFile(args.gateHandoff)?.handoff ?? null;
    if (gateHandoff !== null) {
      commitOutputs.push(...resolveStepOutputs(gateHandoff));
    }
  }
  const enteredIndex = phases.findIndex((phase) => phase.name === advancement.to);
  const armed = enteredIndex < 0
    ? null
    : armManualCheckpointGate(state, blueprint, phases, enteredIndex);
  return {
    result: {
      status: 'advanced',
      from: advancement.from,
      to: advancement.to,
      blueprint,
      skill: fromPhase.skill,
      commitIndex: phases.indexOf(fromPhase) + 1,
      commitTotal: phases.length,
      commitOutputs,
      commitKey: `phase:${blueprint}:${advancement.from}:${enteredAt}`
    },
    write: (c: string) => {
      const next = advancement.write!(c);
      if (next === null) return null;
      return armed ? applyPendingCheckpointToStateContent(next, armed) : next;
    }
  };
}

function main(): void {
  let args: CliArgs;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
    process.exit(2);
  }

  let decision: AdvanceDecision;
  try {
    decision = withLeaseLock(null, () => withProgression<AdvanceDecision>((state, snapshot, content) =>
      decide(args, state, snapshot, content)));
  } catch (error) {
    process.stderr.write(`advance-phase: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }

  switch (decision.status) {
    case 'advanced':
      process.stdout.write(`advance-phase: ${decision.from} -> ${decision.to}\n`);
      try {
        commitStepOutputs({
          blueprint: decision.blueprint,
          skill: decision.skill,
          step: decision.from,
          index: decision.commitIndex,
          total: decision.commitTotal,
          outputPaths: decision.commitOutputs,
          commitKey: decision.commitKey
        });
      } catch (error) {
        process.stdout.write(`advance-phase: step commit warning: ${error instanceof Error ? error.message : String(error)}\n`);
      }
      process.exit(0);
      break;
    case 'already-left':
      process.stdout.write(`advance-phase: phase ${decision.from} already left; current phase is ${decision.current}\n`);
      process.exit(0);
      break;
    case 'cohort-waiting':
      process.stdout.write(`advance-phase: recorded ${decision.from}; cohort slot waiting on ${decision.waitingOn.join(', ')}\n`);
      process.exit(0);
      break;
    case 'refused':
      process.stderr.write(`advance-phase: refused: ${decision.message}\n`);
      process.exit(1);
  }
}

if (import.meta.main) {
  main();
}
