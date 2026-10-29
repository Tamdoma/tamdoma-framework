# Plan: blueprint-identity-progression

Phase progression compares blueprints by file identity, not text. Four comparison sites still use `===` on the raw `blueprint` field; switch each to `sameBlueprintIdentity` with the string guards the design locks, and prove the close through existing in-process `decide()` tests on real parsed handoffs.

## Read-first

- `.claude/workflow/scripts/advance-phase.ts` — `blueprintPhaseRecords`, `recordSuperseded`, `recordSupersededByRerun`, `checkManifestRule`, `decide`.
- `.claude/hooks/infrastructure/residue-triage.ts` — `hardBreakReplaced` (~line 675, the only handoff blueprint compare), `recordHardBreak`, `attemptEvidenceClear`, `candidateClear`.
- `.claude/hooks/infrastructure/blueprint-resolution.ts` — `sameBlueprintIdentity`, `blueprintFileKey`, `resolveBlueprint` (workspace lookup order).
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — `resetAll`, `seedRecord`, `writeRootWorkspaceSentinel`/`ws*` workspace helpers, `runDecide`, worker-identity break tests.
- `.claude/hooks/infrastructure/paths.ts` — `activeWorkspace`, `specPath`, `resolveRepoPathField`.
- `.claude/hooks/infrastructure/phase-actor.ts` — `parseEffectivePhases`, `parseWorkspaceStateSnapshot`.
- Precedent: `.claude/hooks/infrastructure/walk-receipt.ts` line 58 (guarded identity compare), `hook-state-checkpoint.ts` lines 711/733/1009.
- `learnings/history/2026-09-29-bare-blueprint-name-needs-workspace.md` — bare name resolves only inside the active workspace; root state needs `workspace:`.
- `learnings/history/2026-10-24-test-change-trailer-single-line.md` — `Test-Change:` trailer is one line.

## Decisions

- D1: `blueprintPhaseRecords` admits a record only when `handoff.blueprint` is a string whose identity matches the resolved state's blueprint: `typeof handoff.blueprint === 'string' && sameBlueprintIdentity(handoff.blueprint, blueprint)`. A missing or non-string blueprint never matches (design's "Blueprint-mode phase selection must not match a missing blueprint"). Both sides can be any resolvable form: bare, `package/name`, or repo path (`blueprintFileKey` accepts `.md` repo paths).
- D2: In `recordSuperseded` and `recordSupersededByRerun`, each `other.handoff.blueprint === entry.handoff.blueprint` becomes `typeof other.handoff.blueprint === 'string' && sameBlueprintIdentity(other.handoff.blueprint, entry.handoff.blueprint)` (live-scan sites) and `typeof handoff.blueprint === 'string' && sameBlueprintIdentity(handoff.blueprint, entry.handoff.blueprint)` (attempt-scan sites). `entry.handoff.blueprint` is guaranteed string by D1, so no guard is needed on that operand.
- D3: Residue replacement in `hardBreakReplaced`'s `collect()` replaces `handoff.blueprint !== factHandoff!.blueprint` with an absence-aware compare: `handoff.blueprint === undefined ? factHandoff!.blueprint !== undefined : (typeof factHandoff!.blueprint !== 'string' || typeof handoff.blueprint !== 'string' || !sameBlueprintIdentity(handoff.blueprint, factHandoff!.blueprint))` returns early (keeps the break). Both absent still match (existing equality preserved); one-sided absence refuses; two strings compare by identity; a non-string blueprint never matches. Implement as a small local `blueprintsMatch` predicate or equivalent inline form; semantics locked, expression shape is A's.
- D4: `sameBlueprintIdentity` is imported only from `.claude/hooks/infrastructure/blueprint-resolution.ts`; no new helper, no write-time normalization of handoffs, `hook-state-checkpoint`/`posttool-core` untouched (design exclusions).
- D5: One unit, serial-solo: every test lands in `phase-advance-decisions.test.ts`, so both surfaces share the test file and cannot split into two disjoint units.
- D6: Fixture uses a minimal `website` package inside the test `TEMP_ROOT` (`manifest.yaml` scope `named`, `ecommerce-website.md` with `workspace_package: website`, `workspace_scope: named`, `artifact_root: website/`, phases `units` parallelizable + `review` plain + `done`), plus `other-website.md` as the different-blueprint counterexample. The `ws*` helpers take a workspace argument defaulting to `global`; the active workspace comes from the root sentinel `workspace: website` via `writeRootWorkspaceSentinel('website')`. Real blueprint resolution reads the fixture package exactly as `resolveBlueprint` reads the shipped `website` package.
- D7: Test names carry the prefix `blueprint-identity:` and are appended to `phase-advance-decisions.test.ts` inside a new section; the `phaseHandoff` helper gains `omitBlueprint`/`rawBlueprint` options for absent and non-string `blueprint` fields.
- D8 (design-vs-brief note): none; brief and locked design agree. Design Q4 option 4a is taken verbatim; there are no `Open for the plan:` questions in the design.

## Condition tracing (each decision vs its criterion's conditions)

- D1 → criteria 1/3/4: records whose blueprint resolves to the same file match; different/absent/non-string blueprints never match. Trace: `handoff.blueprint` value from JSON → filter → `records` → `checkManifestRule` generation check and all supersede/residue loops. Case: T1 (qualified matches bare), T3a (different never counts), T4c (absent/number never match, no crash).
- D2 → criterion 2, both directions, plus the design's attempt-history parity: a failed attempt under one form is superseded by a clean rerun under the other form in the live scan and the attempt scan of both functions. Condition "must supersede": T2a (recordSuperseded, qualified→bare), T2b (recordSupersededByRerun, bare→qualified), T2d (recordSuperseded attempt branch), T2e (recordSupersededByRerun attempt branch). Condition "different/absent must never supersede": T3b (different-blueprint attempt), T4c (absent live record and absent attempt, non-string record, no crash).
- D3 → criteria 2/3/4: replacement only when both blueprints absent, or both strings resolving to the same file. Trace: `factHandoff.blueprint`/`handoff.blueprint` from parsed JSON → `collect()` early-return → `candidates` → `hardBreakReplaced` → `triageRefusals` refusal. Cases: T2c (qualified replaces bare-name break), T3c (different blueprint never replaces), T4a (both absent still match), T4b1/T4b2 (one-sided absence and non-string never replace).
- D4 → all criteria: the shared helper is the one from #357; no parallel normalization. Covered by every test above at once.

## Waves

### Wave 1 — unit `identity-compares` (serial-solo)

Owns: `.claude/workflow/scripts/advance-phase.ts`, `.claude/hooks/infrastructure/residue-triage.ts`, `.claude/hooks/tests/phase-advance-decisions.test.ts` (shared test resource: the file's TEMP_ROOT fixture and `evaluateAttempt` outcome store — all cases live in this one file, so no disjoint split exists). No prerequisite units. Implement with the leaf's own edits (serial-solo rule).

Docs: no agent or human doc is affected — `docs/` and `orchestrator/` mention advance-phase's mechanics but none state the text-compare rule; module header comments stay accurate; inline comment at `blueprintPhaseRecords`/residue `collect()` may name identity matching (unchanged-code style).

## Criterion proofs

Every proof runs in the worktree at the real close boundary: in-process `decide()` through `withLeaseLock(withProgression(...))` against real parsed handoff JSON, workspace-scoped state under `.spec/workspaces/website/orchestrator/`, and real `sameBlueprintIdentity` resolution against the fixture `website` package. Runner exists at `AKROGON_BASE`: `bun test --isolate` is the `hooks:selftest` runner shape; no new proof machinery.

Base run command for the whole file: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` (size: minutes; rerun trigger: any change to the three owned files). Cases natural-red on base are shown by that run; cases green-by-design are shown red by the temporary violation edits below, each discarded before the test commit.

### Criterion 1 — `--manifest` advance on identity match (natural red on base)

- Observation: `runDecide({from:'units', manifest:<ref>})` → `status 'advanced'`, `to 'review'`. Before: refused `matches no admitted record's inputs.manifest_path` (base2 log, T1). Catches: #459 batch-lane handoff refusal in production.
- T1 `blueprint-identity: state bare + handoff qualified advances the manifest close`: `workspace: website` sentinel, ws state `blueprint: ecommerce-website`, record's handoff `blueprint: 'website/ecommerce-website'`, `manifest_path` set, units `['u1']`.
- Checked condition (D1 match): qualified form resolves to same file → filter admits. Red evidence: base refusal output recorded below.

### Criterion 2 — supersede in both directions, both functions + residue (natural red on base)

- Observation: close advances/refuses by supersede checks only. Catches: a failed bare-name attempt blocking every qualified-name rerun forever.
- T2a `blueprint-identity: bare failed record is superseded by a qualified rerun (recordSuperseded)`: plain `review` close; failed unit-less `ecommerce-website` record opens/closes first; clean `website/ecommerce-website` rerun opens after close → `advanced` to `done`. (Failed record must carry the same form as state so it sits in the admitted record set; the rerun is the cross-form candidate.)
- T2b `blueprint-identity: bare failed units record is superseded by a qualified rerun (recordSupersededByRerun)`: `units` manifest close; failed bare record carrying `u1`, qualified clean rerun opened after the failed record opened; evaluator proves `u1` at current revision → `advanced`. Base: `not superseded for phase units` refusal.
- T2c `blueprint-identity: qualified rerun replaces a bare-name break (residue hardBreakReplaced)`: `review` close; `recordHardBreak` on a completed bare-name record; qualified clean rerun opened after `recorded_at` → `advanced`. Base: `triage hard-break ... (disposition: open)` refusal.
- T2d `blueprint-identity: preserved bare attempt supersedes a qualified failure (attempt scan)`: `review` close; failed qualified record; a clean `ecommerce-website` record moved to `attempt_records` (existing seeding pattern: delete from `skill_dispatches`, insert attempt row) opened after the failure closed → `advanced`.
- T2e `blueprint-identity: preserved qualified attempt supersedes a bare units failure (attempt scan)`: `units` close; failed bare units record; qualified clean record moved to `attempt_records` opened after the failed record opened, `u1` complete at current revision → `advanced`.
- Red evidence (base2, `check base2: 1 implementation/check-base2-1793228153455-1993503.log`): all five tests red on base — every `advanced` assertion received `refused` (record excluded from the compare or no replacement found).

### Criterion 3 — different blueprint never matches/supersedes/replaces (violation-shown)

- Observation: refusals above still hold when the only records present name `other-website` (`website/other-website`, same package, different file). Catches: identity compare admitting a same-shape sibling blueprint.
- T3a `blueprint-identity: an other-blueprint record never matches the phase`: only admitted record carries `website/other-website` with a valid manifest; `units` close → refused `matches no admitted record's inputs.manifest_path`.
- T3b `blueprint-identity: an other-blueprint preserved attempt never supersedes`: bare failed unit-less record; `website/other-website` clean record moved to `attempt_records`, opened after close → refused, names the failed record.
- T3c `blueprint-identity: an other-blueprint rerun never replaces a break`: bare-name break; `website/other-website` clean rerun after `recorded_at` plus an `website/ecommerce-website` driver record → refused naming the break problem.
- Violation runs (edit → run → revert):
  - `check v-select-any: 1 implementation/check-v-select-any-1793228167840-1999581.log` — filter admits any string blueprint (`handoff.blueprint !== undefined` replacing `===`): T3a went red with the close `advanced` instead of refusing.
  - `check v-sup-any: 1 implementation/check-v-sup-any-1793228176351-2003726.log` — filter fixed + both `recordSuperseded` compares reduced to presence (`!== undefined`): T3b went red, `advanced` — the other-blueprint preserved attempt superseded.
  - `check v-residue-drop: 1 implementation/check-v-residue-drop-1793228198261-2012029.log` — filter+supersede fixed, residue blueprint term dropped: T3c, T4b1, T4b2 went red, `advanced` — different/absent blueprints replaced the break.

### Criterion 4 — absence/edge semantics (natural red where base diverges; violation-shown where semantics coincide on base)

- Observation: break replacement and close keep working/absent cases per design; no `TypeError` anywhere the compare runs. Catches: `blueprintFileKey`'s `ref.trim()` on non-strings, and absence-vs-string false positives.
- T4a `blueprint-identity: both-absent blueprints still replace a break`: break handoff and rerun handoff both omit `blueprint`; same skill/phase → `advanced`. (Base text compare already matches `undefined === undefined`, but the qualified driver record needed to reach triage is excluded by the D1 filter on base, so the close still refuses — red shown by violation V5 anyway.)
- T4b1 `blueprint-identity: an absent blueprint never replaces a defined break`: bare-name break (`website/ecommerce-website` handoff) + clean blueprint-less rerun + qualified driver → refused naming the break.
- T4b2 `blueprint-identity: a defined blueprint never replaces an absent break`: blueprint-less break handoff + `website/ecommerce-website` rerun + qualified driver; second half adds a `blueprint: 42` rerun handoff → refused naming the break, no crash.
- T4c `blueprint-identity: absent and non-string blueprints never match, supersede or crash the close`: `review` close; failed qualified unit-less record + blueprint-less live rerun + blueprint-less preserved attempt + `blueprint: 42` live record + qualified clean driver opened before the failure closed → refused naming the failed record, no `TypeError`.
- Base red: T4a and T4b2 also refuse on base (the qualified driver record is excluded by the base `===` filter, so the close refuses `advances from its completion`); T4b1 passes on base and is proved by violation.
- Violation runs:
  - `check v-residue-defined: 1 implementation/check-v-residue-defined-1793228203861-2014421.log` — residue compare requires defined fields: T4a went red, close stayed `refused` — absence-vs-absence no longer matches.
  - `check v-residue-drop` (above): T4b1/T4b2 went red, `advanced` — one-sided absence and `blueprint: 42` replaced the break.
  - `check v-sup-absent: 1 implementation/check-v-sup-absent-1793228182883-2006947.log` — supersede compares admit absence (`handoff.blueprint !== entry.handoff.blueprint` → inverted): T4c went red with `TypeError: ref.trim is not a function` thrown from `deleteBlueprintPhaseRecords` after the blueprint-less rerun superseded — direct evidence the crash path is reachable once absence is admitted.
  - `check v-crash: 1 implementation/check-v-crash-1793228214997-2020426.log` — unguarded helper calls (`sameBlueprintIdentity(handoff.blueprint as string, ...)` after `!== undefined`): T4c, T4b1, T4b2 went red with `TypeError` in `blueprintFileKey`'s `ref.trim()` on absent/`42` values.

## Steps

1. Write the eight tests + helpers (website fixture, `ws*` parameterization, `omitBlueprint`/`rawBlueprint`) in `phase-advance-decisions.test.ts`.
2. `akrogon run-check --name base -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` → record natural reds (T1, T2a-e, T2c-style refusals).
3. Run V1–V7 in order (edit → `akrogon run-check` → `git checkout` the edited product file); record each red beside its criterion.
4. Commit tests on `blueprint-identity-progression` with `Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts adds the blueprint-identity cases proving criteria 1-4; no existing expectation changed` (one line).
5. Implementation (implement phase, not here): D1–D3 edits only.

## Open limitations

- Qualified refs to a nonexistent package/blueprint resolve to `null` in `blueprintFileKey` and mismatch everything — inherited `sameBlueprintIdentity` semantics, unchanged.
- State `blueprint` forms other than bare/qualified (e.g. `.md` repo path) work through the same helper; not separately tested — same code path as qualified refs.
