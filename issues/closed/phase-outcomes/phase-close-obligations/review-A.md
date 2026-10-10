# Review A: phase-close-obligations

Base: `495ef81382c71efdce5e5c8152909bef77c7bf7b`
Reviewed head: `55f0d9ceb`
Verdict: `fix`

## Scope reviewed

Whole diff (12 files, +1166/-100) against plan D1-D10 plus the dated
implementation notes, brief criteria 1-9, design exclusions, the report,
and live contracts. No `AREA.md` in the diff. Changed behavior starts at
`advance-phase.ts`, `hook-state-{core,tracking,checkpoint}.ts`, and
`parallel.md`; the unchanged pages making claims about the touched
surface (`invoke-contract.md:172`, `handoff-schema.md:97`) were opened
and still hold.

## Verification evidence

- Full source diff read (`advance-phase.ts` +254/-57, hook-state files,
  `parallel.md`).
- Live traces run from the repo root, all green for the implementation:
  single `killed run:` writer (`skill-completion.ts:222`, consumed by
  `isKilledRecord`); no doc besides `parallel.md` states L02-9 close
  rules (remaining `supersed*` hits are unrelated senses);
  `deleteBlueprintPhaseRecords` callers (checkpoint resolve,
  posttool-core hook advance, CLI) all run inside progression mutations,
  so preservation is additive everywhere close deletes.
- Registry-loss sweep: `grep` for every `skill_dispatches` overwrite and
  delete site (details under F1).
- No suite rerun: the report's evidence is complete (selftest 2954/0,
  parity/contracts/typecheck clean, fail-before at base plus
  deliberate-break red), the diff is unchanged since, and F1 below is
  established by specified behavior plus code trace, which a rerun
  would not strengthen.

## Findings

### F1: same-key redispatch replaces the record without preserving the attempt

- What: `openDeclaredOutputWindow`
  (`hook-state-tracking.ts:114`) overwrites `state.skill_dispatches[key]`
  whenever the previous record is completed (any mode) or unfinished
  non-blueprint. `bindDispatchAgent`'s replacement branch (`:355`) does
  the same for direct-mode same-args redispatch on a completed window.
  Neither calls `preserveAttemptRecord`, so the replaced attempt's
  units, failure evidence and termination vanish from both registries.
- Realistic source: same-handoff redispatch after completion, specified
  L02-8 behavior ("A later admission on the same key replaces a
  completed record") and the bind comment's own "same-args re-dispatch"
  flow. Trace: redispatch with the same handoff path -> pretool
  admission -> overwrite at `:114` (or forked-receipt bind at `:355`).
- Consequence today: the replaced attempt is unrecoverable. Outcome
  stores may keep manifest unit data, but the dispatch record itself
  (dispatch id, opened/completed times, failure evidence, termination
  ref) exists nowhere, including the new `attempt_records`.
- Criterion hit: brief done-criterion 6 (attempt records survive
  hot-registry cleanup and remain readable) and the locked fork text,
  which names replacement explicitly: "a later admission replaces a
  completed record ... Preserve the original attempt outcome ...
  before those operations" (`close-rule-B.md:37`).
- Fix shape (B-sized): preserve-before-overwrite at both sites plus one
  test proving the replaced attempt stays readable. No plan or design
  change needed; D7's mechanism already exists.

### N1: re-entry deletion preserves nothing beyond the walk receipt

- Concern: `enterBlueprintChecked` (`hook-state-checkpoint.ts:744`)
  deletes the leaving walk's blueprint records without preserving;
  only the walk receipt (key/skill/paths/times, no units/failure/
  termination) survives.
- Why deferred: the receipt is the designed re-entry evidence, plan D7
  scoped preservation to close + TTL prune, and brief 6's letter is
  close survival.
- Promote with: a brief outcome or real flow shown to need unit-level
  attempt history across re-entry.

### N2: preserved units miss fallback-shape handoffs

- Concern: `preserveAttemptRecord` uses tracking's `handoffUnitIds`
  (work.items only); handoffs carrying a bare top-level or
  `inputs.unit_id` (the shapes `advance-phase.ts` `handoffUnitIds`
  falls back to) record `units: []`.
- Why deferred: cosmetic (id/paths/failure still preserved) and
  production batch handoffs carry work.items; sharing one helper needs
  moving it (tracking cannot import advance-phase).
- Promote with: a real producer emitting fallback-shape handoffs.

### N3: `attempt_records` has no retention bound

- Concern: every close and TTL prune appends entries nothing ever
  cleans, so hook-state grows monotonically per workspace.
- Why deferred: retention is the Taken design ("attempt history stays
  as evidence"); no growth data today.
- Promote with: measured state-file growth or read/write slowdown in a
  long-lived workspace.

## Notes (no finding)

- Plain-phase CLI closes keep the old record rule (no unit inventory
  exists there); verified unchanged behavior, disclosed in the report.
- Spine stage 8 wires close only; admission/reconciliation stay
  residue-triage owned per the design's spine row and exclusions.
- r4 needed no change (still refuses on manifest match first); the
  report's r2/r3 account covers the replay deltas.

## Re-review (2026-10-09, head `a04ddb863`)

Scope: leaf delta since `55f0d9ceb` (B check.repair commits, merge
integration commits, check.fix deflake; rebase onto main excluded).
Prior verdict and F1/N1-N3 above stand as the initial record.

- Review-A F1 == review-B F2: repaired. Both replacement sites
  (`openDeclaredOutputWindow`, direct bind) now preserve before
  overwriting (`e2595f48d`); two repro tests added (`d68783bd6`);
  close-attempt-records runs 6/6 in the merge log. Confirmed fixed.
- Review-B F1 (self-clearing veto): repaired soundly. Close and
  supersession share `unitsProvenComplete`, which requires replacement
  proof from a later hard-failure-free attempt for execution/
  context-delivery failures (`2cd7cc4dd` + repro `7996d44b2`).
  Consistent with D4/D5; no plan conflict.
- Merge integration (`c01543361` satellite fixture): sourced to Taken
  Q1-1a + brief 8, assertions preserved, green in merge flow.
- check.fix deflake (`a04ddb863`): deterministic `built_at`, 30/30
  loop green, full suite green. No expectation changed.
- N1-N3 remain deferred by rule (Nits get no repair); none blocks.
- Evidence stands: selftest 2967/0 + parity/contracts/typecheck at
  `a04ddb863` (run in check.fix); no code changed since, so no rerun.

Verdict: `ready`.
