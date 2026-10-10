# Review A: residue-triage (check.review)

Base: `af72f4f4e746dfa52c9b81c1da2358737ad86911`
Reviewed head: `8100a036a8440c4a63a05262388a19effd5e1ecd`
Mode: blind initial review (slot A); peer review not read.

## Scope checked

Judged the whole diff against plan D1–D9, the brief's ten done-criteria,
the design's binding decisions/exclusions/foreclosures, and the report.
No `AREA.md` in the diff. Opened the doc pages for the changed behavior
(`orchestrator.md` trigger map, `verification.md`, `residue-triage.md`,
`startup.md`, `parallel.md`); the in-lane stale-doc repairs
(per-finding field name, triage close conditions) are accurate and no
further stale claim was found. Exclusions respected: `unit-outcomes.ts`
untouched, no retirement writes (only the guard test), no per-checker
flags, manifest/gate close rules unaltered (triage runs after them).

## Verification evidence (rerun by this seat)

- New unit suites: 30 pass across the four `residue-*` files.
- Spine: 21 pass, 2 todo (stages 7–8 stand-ins kept) on committed fixtures.
- Workflow checks: 13 pass (`check-residue-acceptance`,
  `check-residue-triage-proof`).
- `hooks:typecheck` clean; `hooks:parity` 23 pass; `contracts:verify` ok.
- Full `hooks:selftest` per report: 2571 pass, 0 fail at `1837bf250`;
  the delta to the reviewed head is two doc lines, and the one test file
  reading those docs (`extension-selection-flow`, substring assertions
  untouched by the edit) passes 12/12 at HEAD.
- Recording verified: single fixture commit (no hand-patch), model/date/
  source-revision/capture-command present, `source_revision` resolves to
  the U7 code commit, report/log hashes match, transcript replays the
  Sonnet 5.5/high tier with consistent ids, instructions read, triage
  instructions unchanged since the recording.

## Findings

### F1 (Fix): effort hard-break fact key includes a random record_id, defeating required idempotency

- Source: a persisting effort mismatch plus routine reconcile reruns.
  `buildRecord` mints `record_id: crypto.randomUUID()` on every build
  (`effort-evidence.ts:240`); reconcile's mismatch path rebuilds and
  calls `writeFailure` with the fresh id on every run while the mismatch
  persists. `setEffortFailure` hashes
  `` `${skill} ${phase} ${record_id}` `` into the fact detail, so each
  rerun mints a new fact key and a new triage problem for the same
  occurrence.
- Consequence today: unbounded duplicate facts/problems per rerun for one
  occurrence, corrupting the per-occurrence identity the design requires.
  (Verdicts stay correct only because close skips effort-boundary
  problems and the signals loop follows the latest entry.)
- Hits: plan implementation note 5 (idempotent per
  boundary/phase-or-dispatch/detail-hash) and design Q2 scope
  (acceptable per occurrence), via brief C3/C4.
- Repair: drop `record_id` from the effort fact detail (skill+phase
  suffice) and mirror the change in `effortProblemId`, plus a test
  pinning one fact/problem across repeated writes with differing ids.

### N1 (Nit): plan note 1 misstates the compat reader

Implementation note 1 says `getPendingVerificationGate` returns the
earliest entry; the code returns the latest write, which the pre-existing
overwrite test requires. Reproduced by reading
`hook-state-tracking.ts` against the note. Deferred: leaf-folder doc
only, code is correct. Promote if compat semantics get pinned anywhere
else. Suggested fix: one word in the note.

### N2 (Nit): recorded recommendation can differ from what the operator read

`recommend()` returns harmless for any two non-empty strings. Prod
builders pass empty uncertainty so prod yields fix, but the committed
replay problem with stated evidence+uncertainty gets code-harmless while
the recorded model report says fix, and the CLI records the code value
beside the operator words. Deferred: no criterion distinguishes the two
values and the operator decision is unaffected. Promote if audit
requires record-equals-shown.

### N3 (Nit): admission cannot enforce re-entry voiding

`EnforcementContext` carries no `phase_entered_at`, so the rules pass no
freshness and a re-entered phase's stale acceptance still admits spawns;
close refuses. Reproduced by code reading; disclosed as report
limitation 1. Deferred: nothing can complete wrongly, at most wasted
work. Promote with a re-entry flow where admission-allow causes harm
beyond wasted work.

### N4 (Nit): CLI operator identity defaults to 'operator'

Omitting `--operator` records unattributed acceptances against the
design's operator-scoped acceptance. Deferred: single-operator common
case, no criterion requires a real identity. Promote with a
multi-operator audit need.

### N5 (Nit): full gate output stored twice per failure

Each failure persists full bytes in both the finding record and the
triage problem evidence inside `hook-state.json`, read on every hook
invocation. Deferred: the design explicitly forbids truncation and no
perf criterion exists. Promote with measured state bloat (e.g. evidence
spill to sidecar files).

### N6 (Nit): repeated fact writes wipe fix markers

`recordHardBreak` and the tracking writers overwrite the problem record
unconditionally, so a repeated write drops a recorded `fix` answer back
to open. Realistic source: reconcile rerun on a persisting mismatch.
Deferred: every reader refuses both statuses identically, so no verdict
changes. Promote if any reader distinguishes fix from open.

## Verdict

`fix` (F1 only; all criteria otherwise prove green with the evidence above).
