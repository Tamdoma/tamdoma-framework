# Plan: manual-phase-close

## Design answers

No `Open for the plan:` questions exist in design.md; the binding decisions are taken verbatim. Direct synthesis (debate: no).

## Decisions

- D1: Keep all ten `skill: manual` phases; flip each to `checkpoint: true` in the seven blueprint files. The phases are `project-init` (advertising-landing-page, ecommerce-website, local-business-website, national-brand-website), `fixture-setup` (fixture-extension-proof), `pr-final-review` (data-led-pr-campaign), `consumption-finalize` (technical-seo-fix), and `seo-audit-call` (ecommerce, local-business, national-brand). Deleting a phase would shift indices; a nominal dispatch record was rejected (design Q1, Q2).
- D2: Update each blueprint's own prose to match the flag: Phase-Index checkpoint columns (`No` -> `Yes`), `**Checkpoint:** No` bullets, and the `actor`/`checkpoint` fields in the seo-audit-call table rows (`6d`) that list the call as `blueprint call` with `No`.
- D3: Phase-0 prose drops only the commands proven to run before blueprint entry: `/admin-project-init`, `/admin-activate-workspace`, `/admin-select-blueprint` (ecommerce :596-598, local-business :625-627, national-brand :599-601). The business-input folder creation and `mode: blueprint` update stay; advertising-landing-page's Phase 0 (no such commands today) keeps its workspace/business-input setup unchanged.
- D4: One blueprint check in `blueprint-checkpoint-cadence.test.ts`: every `skill: manual` phase parsed out of every `.claude/workspaces/*/blueprints/*.md` file on disk must carry `checkpoint: true`. The check reads the blueprint folder directly (its existing `blueprintSources` walker), never a copied list, so a planted blueprint fails. A scratch-tree variant proves the same function reports a planted `skill: manual` + `checkpoint: false` phase.
- D5: `EXPECTED_CHECKPOINTS` gains `project-init` on the four phase-0 blueprints, `seo-audit-call` on the three website blueprints, `consumption-finalize` on website/technical-seo-fix, `pr-final-review` on seo/data-led-pr-campaign.
- D6: Scenario tests in `manual-phase-close.test.ts` drive the real machinery in-process against a temp git root with the real shipped blueprint files copied in: `enterBlueprintChecked`/`resolveCheckpointGate`/`armManualCheckpointGate`/`getCheckpointGate`/`withProgression` for entries, approvals and skips; `openDeclaredOutputAuthority` + `completeDispatch` (the step-commit-baseline.test.ts pattern) for worker-phase completions and step commits; `readHookState` for dispatch records, outcomes and `checkpoint_gate`.
- D7: The seo-audit-call scenario seeds the caller at `seo-audit-call` with an armed manual gate (the arm already exists because a resolved checkpoint arms the next phase at `hook-state-checkpoint.ts:415`), writes the root sentinel `blueprint_call:` frame, switches the sentinel `workspace:` to `seo`, runs a two-phase minimal-shape seo callee walk (the real `technical-seo-audit` blueprint file) whose last worker phase step-commits, restores `workspace: website`, then approves the caller gate. Asserts: caller hook state survived the excursion, callee reached `completed`, the callee's last worker phase git-committed before the approval, and approval advances caller to `seo-fix-call` with a new armed gate.
- D8: The decline/abort scenario approves `seo-audit-offer` (first answer), opens the excursion, then resolves the caller's armed `seo-audit-call` gate with action `skip` (second answer, the operator control `CHECKPOINT OVERRIDE: SKIP` per userprompt-controls.ts:204-240): caller advances to `seo-fix-call` with a `skipped` outcome recorded for `seo-audit-call` and the next manual gate armed.
- D9: `blueprint-call.md` runbook edits: Drive Rule step 2 names the second operator answer (skip the caller's armed `seo-audit-call` gate via `CHECKPOINT OVERRIDE: SKIP`) besides recording `skipped_phases` on the next handoff; step 8 states the caller's checkpoint approval comes only after the restore; Abort Rule adds the same skip instruction. Prose names the mechanism (armed gate + skip control), not copied sentences.
- D10: fixture-extension-proof scenario: `enterBlueprintChecked` on the shipped blueprint arms `fixture-setup`; approval advances to `fixture-evidence-capture` (selected extension `fixture-extension-proof`); in-process `completeDispatch` for `test-verify` walks the two inserted phases to `fixture-final-check` and `getCheckpointGate()` is null there.
- D11: Parked project-init walks are out of scope (sibling leaf phase-reconcile). `seo-fix-call` (already `checkpoint: true`) and `seo-audit-offer` (already armed) stay unchanged. No checkpoint machinery changes.

## Interfaces

- Blueprint phase frontmatter: `skill: manual` + `checkpoint: true` + `actor` + optional `invokes_blueprint` + optional `approval_required`. Names unchanged.
- Hook state: `checkpoint_gate` (phase, phaseIndex, skill, status, phase_entered_at), `checkpoint_outcomes[<bp>:<idx>:<phase>:<enteredAt>]` (outcome, origin 'user-command'), `skill_dispatches`, `step_commits`.
- State: `.spec/orchestrator/state.md` root sentinel (`workspace:`, `blueprint_call:` frame) and `.spec/workspaces/<ws>/orchestrator/state.md` per-workspace state.
- Approvals: `resolveCheckpointGate({action: 'approve'|'skip'})`; operator surface `A`/`APPROVE` and `CHECKPOINT OVERRIDE: SKIP` via userprompt-controls.ts.

## Read-first

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (:273-465 gate transition, :695-731 advanceFromChecked, :757-884 enterBlueprintChecked)
- `.claude/hooks/infrastructure/hook-state-core.ts` (:429-459 HookStateData, hook-state path)
- `.claude/hooks/infrastructure/paths.ts` (:160-209 activeWorkspace, workspaceSpecDir)
- `.claude/hooks/userprompt/userprompt-controls.ts` (:91, :139-170, :204-260)
- `.claude/hooks/posttool/skill-completion.ts` (:404-440, :929-955)
- `.claude/hooks/infrastructure/step-commit.ts`, `step-baseline.ts` (:19-30 blocklist, :62-110 resolveStepOutputs/commitSourcesFor)
- `.claude/hooks/tests/step-commit-baseline.test.ts` (in-process admit/completeDispatch/commit pattern)
- `.claude/hooks/tests/checkpoint-skip.test.ts` (gate seeding, outcomes)
- `.claude/hooks/tests/manual-gate-entry.test.ts` (withProgression + enterBlueprintChecked)
- `.claude/hooks/tests/validate-phase-sequence.test.ts`, `hook-state.test.ts` (workspace-scoped state, extension-selected phases, `activateFixtureState`)
- `.claude/hooks/tests/harness/temp-project-root.ts`, `state-fixtures.ts`
- `.claude/workflow/orchestrator/blueprint-call.md`, `workspace-activation.md`, `interaction-checkpoints.md`
- `.claude/extensions/fixture-extension-proof/extension.md`
- The seven blueprint files under `.claude/workspaces/{landing-pages,website,seo,global}/blueprints/`

## File/criterion checklist

Wave 1 (disjoint paths):

- U1 `.claude/hooks/tests/manual-phase-close.test.ts` (new) — scenario tests for criteria 1, 2, 4, 5, 6, 7.
- U2 `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` — `EXPECTED_CHECKPOINTS` updates + the D4 manual-checkpoint check + planted-blueprint scratch case (criteria 1 table, 3). No worker resource shared with U1.
- U3 `.claude/workflow/orchestrator/blueprint-call.md` — Drive Rule steps 2 and 8, Abort Rule (criterion 6's runbook half).

Wave 2 (needs nothing but owns the same blueprint surface):

- U4 `.claude/workspaces/{landing-pages,website,seo,global}/blueprints/` seven blueprint files — flag flips and prose updates (criteria 1, 2). One unit owns all seven files: they are one mechanical change class; U4 waits on nothing but lands while U1/U2 tests stay red until it does.

Serial-solo check: two waves, wave 1 has 3 units — not serial-solo; implement-issue may wave them. U4 can land in parallel with U1-U3 since it owns disjoint paths; the wave grouping puts it in wave 2 anyway to keep plan order simple. Revised: U4 is independent — move to wave 1 (4 units max... capped at 3). Keep U4 in wave 2: wave 1 = U1,U2,U3; wave 2 = U4. U4's only "dependency" is nothing; it just runs second so U1/U2 tests are written against the target shape before the flips land.

Docs affected: `.claude/workflow/orchestrator/blueprint-call.md` (runbook text, U3). No agent docs affected — phase names, skill routing and checkpoint semantics are unchanged; only the flag flips and blueprint prose the files own.

## Criterion -> observation

1. Fresh entry arms project-init; approval advances to info-gathering with no project-init dispatch record.
   - Observation: `enterBlueprintChecked` result `entered`/`project-init`; `getCheckpointGate().phase === 'project-init'`; after `resolveCheckpointGate({action:'approve'})`, workspace state phase `info-gathering`, index 1; `readHookState().skill_dispatches` holds no record for `project-init`.
   - Failure caught: a `checkpoint: false` project-init arms nothing and approval is a no-op (the #258 trap).
   - Command: `bun test --timeout=30000 ./.claude/hooks/tests/manual-phase-close.test.ts` (one workspace per assertion loop over the four blueprints). Size: seconds. Rerun: on any blueprint or checkpoint-machinery change.
   - Cadence half: `EXPECTED_CHECKPOINTS` gains `project-init`; run `bun test ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`.
2. project-init prose keeps business-input setup, drops pre-entry commands.
   - Observation: per blueprint, the Phase 0 section keeps `/.spec/shared/business/` and `mode: blueprint` (or the landing-page workspace anchors); the three website blueprints contain no `admin-project-init`/`admin-activate-workspace`/`admin-select-blueprint` lines inside the Phase 0 actions.
   - Command: same test file (prose assertions over shipped files). Red until U4 lands.
3. The check refuses a non-checkpoint manual phase on every blueprint file, including planted ones.
   - Observation: live run reports zero violations post-flip; scratch tree with a planted `skill: manual` + `checkpoint: false` blueprint reports exactly that file/phase.
   - Command: `bun test ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`. Size: seconds. Rerun: on any blueprint file change.
4. Terminal manual phases finish on approval.
   - Observation: seeded at `pr-final-review`/`consumption-finalize` with armed manual gates, `resolveCheckpointGate({action:'approve'})` resolves with `advancement.to === 'completed'`; workspace state reads `phase: completed`.
   - Command: same test file. Size: seconds.
5. seo-audit-call keeps its gate armed through the excursion; approval after return moves caller to seo-fix-call.
   - Observation: caller `checkpoint_gate.phase === 'seo-audit-call'` while sentinel `workspace: seo`; callee `technical-seo-audit` walk reaches `phase: completed` and its last worker phase produces a git commit (new HEAD sha); after restoring `workspace: website`, approving resolves caller to `seo-fix-call` with a new armed gate; caller state `phase: seo-fix-call`.
   - Command: same test file. Size: seconds. Rerun: on blueprint-call machinery or blueprint change.
6. Decline/abort: operator skip of the armed call gate moves caller on with `skipped` recorded.
   - Observation: after `resolveCheckpointGate({action:'skip'})`, `checkpoint_outcomes` entry for `seo-audit-call` has `outcome: 'skipped'`; state `phase: seo-fix-call`; new gate armed for `seo-fix-call`.
   - Command: same test file. Plus blueprint-call.md content check inside the same file's runbook assertions (D9's instruction present).
7. fixture-setup closes on approval; walk reaches fixture-final-check ungated.
   - Observation: entry arms `fixture-setup`; approval advances into `fixture-evidence-capture`; two `test-verify` dispatches walk to `fixture-final-check`; `getCheckpointGate() === null`; state `phase: fixture-final-check`, index 3.
   - Command: same test file.

## Verification

- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` covers every criterion; `akrogon run-check` wraps each planned criterion test run.
- `akrogon run-check --name cheap -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify:cheap'"'"''` — repo-wide cheap check the merge config already names.
- No merge_checks additions; the brief names no whole-suite requirement beyond existing checks.

## Test-first commits

Tests land on the leaf branch before blueprint/runbook edits: `manual-phase-close.test.ts` and the cadence-table/check edits are committed red, then U3/U4 turn them green.

### Red evidence (pre-flip tree)

- `check manual-phase-close-tests: 1` — `implementation/check-manual-phase-close-tests-1792263851452-3991470.log`. Cadence file red on its new assertions; the shared-process run also shows the known `parseBlueprintPhases` null pollution in the pre-existing research tests — see `manual-phase-close-scenarios` for the isolated-file baseline.
- `check manual-phase-close-scenarios: 1` — `implementation/check-manual-phase-close-scenarios-1792263863888-4007150.log`. All 12 scenario tests red on the current tree: `project-init checkpoint armed on entry` received null x4, `checkpoint prose` No, `armCurrentGate` null for pr-final-review/consumption-finalize, `call gate armed on arrival` received null, `call gate bound to its entry` undefined, runbook missing `CHECKPOINT OVERRIDE: SKIP`, `fixture-setup checkpoint armed on entry` received null.
- `check manual-phase-close-cadence` (direct `bun test` of the cadence file): the new live check reports exactly the ten violations (four `project-init`, three `seo-audit-call`, `pr-final-review`, `consumption-finalize`, `fixture-setup`); the planted case passes.

## Implementation notes

- 2026-10-17 (check.fix round 3): corrects D7's "git-committed (new HEAD sha)" phrasing. Brief criterion 5 and `design.md` require the callee's "final step commit" — the synchronous step-commit completion Drive step 7 names ("commits its declared step outputs synchronously at completion; that step commit must finish before restoring the caller") — never a new HEAD SHA. Under shipped contracts `seo-analysis` has no committable declared outputs: its `outputs_written` resolve to the canonical `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<slug>` pack, `step-baseline.ts:18-20` excludes `.spec/` from commits by design, and promotion moves the pack to `.spec/shared/deliverables/` inside verified completion, so its commit evaluation legitimately reports "nothing changed". The criterion's proof is therefore: the step-commit evaluation finished synchronously before caller restore (the `[step-commit] ... nothing changed, skipping` line) and the durable artifact — the promoted pack with `promotion.yaml`, `findings.json`, `remediation-plan.md` — exists at the shared root, both asserted in C5.
