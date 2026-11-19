# Sub-brief 2 — U2: advance-phase stored-field handoff view

Worktree: /home/ivan/.akrogon/worktrees/framework/design-close-evidence-u2
Created at commit: 59278ed2d (HEAD after wave-1 cherry-pick)

## 1. Goal

The phase close survives pruned handoff files: `advance-phase.ts` resolves every dispatch record's handoff facts from stored `work_identity` (U1's new fields) with the file as fallback, and a tied record it cannot resolve at all gets a named recovery refusal instead of silently passing. Plan decisions: D3 (one view), D4 (named refusal), D8 (header comment).

## 2. Acceptance criteria

1. One view builder produces, per record/attempt: `mode`, `skill` (handoff skill), `blueprint`, `phase`, `units`, `manifest_path`, `manifest_resolved`, `unit_dispatch`, `worker_skill`, `route`, `handoff_id`, `step_outputs`, `repairs_envelope`, `resolvable` — stored `work_identity` fields first when `work_identity.mode !== undefined` (the new-shape marker), parsed file as fallback, else null.
2. Every advance-phase reader consumes the view: `blueprintPhaseRecords` (rename it `handoffRecords`), `isRepairRecord`, `recordManifest`, `manifestDirForRecords`, `recordSuperseded`, `recordSupersededByRerun`, `unitsProvenComplete`, `recordExcusedByProof`, `supersededWindows`, `originUnitIds`, `triageRefusals`'s dispatch lookup, and the commit loop's `resolveStepOutputs` (which becomes `entry.view?.stepOutputs ?? []`). `checkGateRule`'s gate-only fields (`inputs.phase_handoff_path`, gate receipt dirs, `handoff.id`) keep the file read; when the file is gone degrade to a refusal naming `view.handoff_id`.
3. Tied-unresolvable refusal: a record with no usable view is tied when `work_identity.phase === <from>` && `work_identity.phase_entered_at === enteredAt`, OR `record.skill === <closing phase's skill>` && `record.opened_at > enteredAt`. A tied unresolvable record refuses: `record <key> cannot be resolved (handoff file gone and no stored fields); enter that record's dispatch through .claude/workflow/scripts/enter-blueprint.ts <blueprint> --bind <k=v,…> --at <next phase>`, using `work_identity.bindings` when present and omitting `--bind` otherwise. Untied records are skipped. The scan runs in `decide` after `handoffRecords` and before the manifest/gate rules so it is not masked by `matches no admitted record`.
4. The header comment at the top of `advance-phase.ts` is updated where it says evidence is "the handoff files admitted records name" — evidence is now stored work identity first, handoff file second.
5. `bun run hooks:typecheck` passes.

## 3. Read-first list

- `.claude/workflow/scripts/advance-phase.ts` whole file (1047 lines): `blueprintPhaseRecords` L150, `PhaseRecord` L117, `handoffPhase` L172, `handoffUnitIds` L187, `isRepairRecord` L215, `recordSuperseded` L243, `recordSupersededByRerun` L271, `manifestDirForRecords` L372, `unitsProvenComplete` L409, `recordExcusedByProof` L434, `originUnitIds` L447, `checkManifestRule` L469 (incl. the `recordManifest` closure L485), `checkGateRule` L546, `supersededWindows` L633, `triageRefusals` L741 (dispatch lookup ~L777), `decide` L795 (records built L865, checkpoint branch L850, plain-phase branch L867, commit loop L931), `main` L988.
- `.claude/hooks/infrastructure/hook-state-core.ts` `WorkIdentity` — U1 adds `handoff_id`, `worker_skill`, `mode`, `route`, `manifest_path`, `unit_dispatch`, `step_outputs`; `mode !== undefined` is the new-shape marker.
- `.claude/hooks/types.ts` `ParsedHandoff` — the view's synthesized handoff keeps this shape.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` `isUnitDispatch` L451 (predicate: non-empty `work.items` + string `inputs.manifest_path`), `requestIdFor`, `transferInventory` signatures.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — fixture records carry no `work_identity`; the file-fallback leg must keep them working.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `PhaseRecord` becomes `{ key, record, handoff: ParsedHandoff | null, view: HandoffView | null }` (`handoff` nullable because the file may be gone; `view` null when unresolvable). Add `interface HandoffView` with the fields in criterion 1; `repairs_envelope` = parsed repairs envelope of the resolved `manifest_path` (today's `isRepairRecord` body), `manifest_resolved` = string manifest_path came from somewhere.
- `handoffRecords(state, blueprint, phase)`: same membership scan; per record build `viewFor(record)` — `wi.mode !== undefined` → view from `work_identity` (`units` = `wi.units`, `manifest_path` = `wi.manifest_path`, `unit_dispatch` = `wi.unit_dispatch`, `step_outputs` = `wi.step_outputs`, `skill`/`blueprint`/`phase`/`mode`/`worker_skill`/`route`/`handoff_id` from wi fields; `resolvable` = true); else file parses → view from `ParsedHandoff` (`units` = `handoffUnitIds`, `manifest_path` = `inputs.manifest_path`, `unit_dispatch` = `isUnitDispatch`, `worker_skill` = `handoff.skill`, `step_outputs` = `resolveStepOutputs(handoff)`, `handoff_id` = `handoff.id`, `resolvable` = true); else `view = null`, `handoff = null`. Membership keeps today's rule (file-parsed blueprint+phase match) PLUS old-shape `work_identity` records whose `blueprint`/`phase` match (`sameBlueprintIdentity` for blueprint) — those enter with null view.
- Reader swaps are mechanical: `entry.handoff.X` → `entry.view.X` for `skill`, `blueprint`, `phase`, `units` (via `view.units`, not `handoffUnitIds`), `id` (via `view.handoff_id`), `inputs.manifest_path` (via `view.manifest_path`/`view.manifest_resolved`), `isUnitDispatch` (via `view.unit_dispatch`), `isRepairRecord` (via `view.repairs_envelope`). `checkManifestRule`'s `recordManifest` returns `resolveRepoPathField(view.manifest_path)` or null when `!view.unit_dispatch`. Records with `view === null` are skipped inside every reader loop (they cannot match, supersede, or prove) — null-guard each access.
- `originUnitIds` and `triageRefusals`'s dispatch-attributed scope: resolve `origin.dispatch_id`/`problem.dispatch` through `state.skill_dispatches` + the view builder first; keep `parseHandoffFile` fallback for ids not in state.
- `unresolvableTiedRecords(state, from, enteredAt, closingSkill, blueprint, nextPhase)` helper: scans `state.skill_dispatches` for view-null or no-`work_identity`-no-file records, applies the D4 tie, returns named refusals. Called in `decide` right after `records` is built (before `args.manifest`/`args.gateHandoff` rules); only tied names are pushed.
- `handoffPhase` (deferred progressions' own-file read) and `deleteBlueprintPhaseRecords` stay unchanged.
- Header comment: update the "handoff file a record names is the evidence" line.

## 5. Do-not, reasons and exceptions

- Do not write or edit test files: the criterion tests are A's and currently red; they go green only through this product code. A red planned test is a mismatch, not a fix.
- Do not change `unit-outcomes.ts`, `design-prep.ts`, or any file outside `advance-phase.ts` — U3 owns those.
- Do not weaken any refusal: view-null records must never count as completed, superseding, or coverage-satisfying.
- Do not touch `checkGateRule`'s file reads for gate-only fields — the plan keeps them; the only change is the gone-file degradation naming `handoff_id`.
- Do not run `git stash` in any form (shared stash across worktrees); WIP goes in a commit, `git reset --soft <creation commit>` + one commit before returning.
- Do not stop processes by pattern; `akrogon stop-run <run-id>` only.
- Scope/interface changes return as mismatch. Exception: a revised brief from A.

Restated: advance-phase.ts only, no test edits, no weakened refusals, no stash, no pattern kills.

## 6. Ordered steps

1. `HandoffView` type + `viewFor(record)` builder + rename `blueprintPhaseRecords` → `handoffRecords` with view population (criterion 1).
2. Mechanical reader swaps through `PhaseRecord.view` with null guards (criterion 2).
3. `unresolvableTiedRecords` + `decide` call site after `const records = handoffRecords(...)` (criterion 3). Format exactly: `record <key> cannot be resolved (handoff file gone and no stored fields); enter that record's dispatch through .claude/workflow/scripts/enter-blueprint.ts <blueprint> --bind <k=v comma list> --at <advancement.to>` — the test asserts `gone-ghost`, `gone-noid`, `enter-blueprint.ts satellite-network-v2`, `network-build` appear and `matches no admitted record`, `gone-untied` do not.
4. `checkGateRule` gone-file degradation naming `handoff_id` (criterion 2 tail).
5. Header comment (criterion 4).
6. Commit once: `feat(design-close-evidence): resolve close records from stored work identity`. No Test-Change trailer (no test file changed).

Advisory size: 1 file, under 40 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` from the worktree, citing the `check <label>: <exit> <path>` line:

- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u2-decisions -- bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/unit-outcomes.test.ts ./.claude/hooks/tests/unit-outcome-consumers.test.ts`

Do NOT run `design-prep.test.ts`'s close-survival cases — they stay red until U3 lands (frozen manifest lives there); running them is expected-red noise. `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is missing.

## 8. Done-when, evidence and report

Commands exit 0, commit id returned, four report lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
