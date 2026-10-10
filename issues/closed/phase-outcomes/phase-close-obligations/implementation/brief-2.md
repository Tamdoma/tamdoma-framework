# Brief U2: close rewrite (phase-close-obligations)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-close-obligations-u2`. Do all work there, on its detached HEAD (U1 already landed; `deleteBlueprintPhaseRecords` keeps its signature, so no new import is needed for preservation). Commit only your chunk when done and return the commit SHA.

## 1. Goal

The phase closes against current obligations keyed by walk, phase and unit, with evidence bound to artifact revision. Plan D1-D6, leaf AC1-AC5, AC7-AC8 (brief criteria 1-5, 7-8). U3 commits the tests; you verify with scratch repros plus the suite deltas you record.

## 2. Numbered acceptance criteria

1. Round 1 completes units 1-4 and fails unit 5; round 2 carries only unit 5; the close passes. No proven unit reruns.
2. A killed/failed record whose units are all complete+current with confirmed termination does not block. The same record without confirmed termination blocks. Any unit without a complete outcome blocks and is named.
3. A residue list naming only unit 5 proves nothing about units 1-4; each needs its own complete outcome.
4. HALT/effort for one unit blocks that unit (refusal names it). Context-delivery/Skill failure for a dispatch blocks every unit in that dispatch (refusal names them). Unknown-origin signals keep the whole-phase refusal.
5. Three designs, selection B, failed gate envelope covering A+B+C: close refuses until a post-selection B-scoped gate rerun passes with `repairs: []` bound to its own handoff id. Dropping A/C repairs without that rerun never passes.
6. Checkpoint approval, entry freshness and the cohort barrier refuse exactly as before.
7. A unit whose output file exists but whose disposition is not complete blocks and is named (fails at HEAD, where file presence counts as done).

## 3. Read-first list

- `.claude/workflow/scripts/advance-phase.ts` (whole file: `checkManifestRule`, `checkGateRule`, `pendingRefusals`, `triageRefusals`, `supersededWindows`, plain-phase branch)
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`readOutcomes`, `unfinishedUnits`, `unitStatus`, `requestIdFor`)
- `.claude/hooks/infrastructure/residue-triage.ts` (`residueDisposition`)
- `.claude/skills/_shared/scripts/active-set.ts` (`readActiveSet`, `readRetiredSet`, `readRetiredPathSet`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`terminationBlocking`, `isNeverForked`, `buildSignalOrigin`, `handoffWritePaths` if exported)
- `.claude/skills/_shared/scripts/gate-repairs.ts` (envelope shape, `gateReceiptDirs`)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

- `advance-phase.ts`:
  - Coverage: replace `manifestMissingUnits` with `unfinishedUnits(manifestDir, manifest)` over the live request. Refusal keeps the shape `manifest coverage incomplete for phase <p>: missing unit outputs: <ids>`.
  - Delete `manifestMissingUnits`. Keep `manifestUnitOutputPaths` for step-commit only.
  - Failed/unfinished records (manifest rule and plain-phase branch): a record is excused iff `recordExcusedByAcceptance` holds OR every unit in its handoff is complete+current (`unitStatus`) AND (`isNeverForked(record)` OR `termination_records[key]` exists). Else refuse naming the uncovered units. Delete the opened_at-ordered supersede loop.
  - `supersededWindows`: a failed window is superseded iff all its handoff units are complete+current. Keep the acceptance path and staleness callers.
  - `pendingRefusals` veto scope: HALT and effort entries map to units via `origin.unit_id` when non-empty, else all units of the `origin.dispatch_id` handoff; refusal names those units (close still refuses, but scoped). Missing or unresolvable origin keeps the existing whole-phase refusal. Context-delivery/Skill-failure failures are per-dispatch through the record excuse check above (that attempt's units are unresolved, so each needs its own later complete outcome); refusals name them.
  - `checkGateRule` active scope: after binding the envelope, read the retired set. If any retired path intersects the gate handoff's covered paths (work outputs plus envelope repair paths) and the latest gate record `opened_at` predates the newest covering `retired_at` (from `readRetiredSet`, `Date.parse`), refuse naming the needed rerun against the active scope. Otherwise drop retired-path repairs and pass iff remaining `repairs` is `[]`. A pre-selection envelope never passes by dropping.
- New `.claude/workflow/scripts/lib/close-obligations.ts` only if it shrinks `advance-phase.ts`; default is inline (fewest files).

Key live facts: `SignalOrigin.unit_id` is set only for single-unit handoffs, else `''` (hence the dispatch fallback above). `readRetiredSet` returns `{path, retired_at}` rows. Spine test already `require`s `advance-phase.ts`, so its exports are import-safe.

Chunks that must land first: U1 (preservation inside the delete path). Paths this unit owns: `advance-phase.ts` plus the optional helper. Shared test resource: none. Consumed output: U1's landed delete path (no API action).

## 5. Do-not, reasons and exceptions

- Do not touch hook-state files, any test, or any doc. Reason: owned by U1/U3/U4/U5. Exception: none.
- Do not change the evaluator, triage, selection, or stop modules. Reason: sibling-owned surfaces; consume their functions only. Exception: none.
- Do not add acceptance, retry-helper, or selection-writer logic. Reason: locked exclusions in the design. Exception: none.
- Do not change scope or an interface on conflict. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction, then wait for a revised brief.

Restated: stay inside `advance-phase.ts` (plus the optional helper), consume sibling modules read-only, add no owned-elsewhere logic, and return a mismatch rather than reinterpreting the plan.

## 6. Ordered steps

1. Read the section 3 files. Write a scratch repro under `$TMPDIR` (never committed) driving the real `advance-phase.ts` on a temp repo through one failing-before scenario (criterion 7: file exists, disposition not complete).
2. Implement the section 4 changes, criterion by criterion.
3. Repro green. Extend the scratch repro to criteria 1, 2, 5 at least; record results.
4. Run `bun run hooks:typecheck` and the section 7 command green.
5. Run `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` and `bun test --isolate ./.claude/hooks/tests/unit-outcome-spine.test.ts`; record exactly which failures are the r2/r3/r4 + stand-in deltas owned by U3/U4. Any other red is yours to fix.
6. Commit only your chunk; return the SHA with the section 8 report.

Advisory size: about 2 files and under 16 turns.

## 7. Commands

Run from the worktree root:

```sh
export AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold per the scratch repros, typecheck and section 7 are green, and step 5 deltas are exactly the U3/U4-owned ones. Paste command results and repro evidence. No `Test-Change:` trailer (no test file changed). Never commit anything under `issues/`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
