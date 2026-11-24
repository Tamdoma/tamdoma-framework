# Plan: walk-gates-carry-phase

Slot A plan.synthesis. Source: `brief.md` + `design.md` in this folder (design wins on conflict; none found). No `Open for the plan:` questions — the design resolves every implementation choice.

## Decisions

- **D1 — Shared lookup in `handoff-route.ts`.** New exported `resolveWalkRepairsPhaseMatch(carrier: { skill?: string; route?: string }, read: EffectivePhaseSnapshotResult): WalkRepairsPhaseMatch` placed beside `resolveHandoffPhaseDetailed`, where design puts it. Result: `{ status: 'earlier' | 'current-or-later'; phase: ParsedPhase } | { status: 'none' }`. Match: unique `ParsedPhase` with `repairs_with !== undefined` whose `phase.skill === carrier.skill?.toLowerCase()` and `phase.route === carrier.route` (undefined route matches an undefined route key). Zero or 2+ candidates → `none`. `read.kind === 'missing-state'` or `read.resolution.status !== 'resolved'` → `none`. Current-slot index: `null` when `snapshot.currentPhaseIndex === null`, `snapshot.phase === 'completed'`, or the index is past the last phase — computed via `getSlotForPhaseIndex(computePhaseSlots(phases), snapshot.currentPhaseIndex)`, never a second slot computation (design interface line). `null` current slot ⇒ any match is `earlier`; otherwise `earlier` iff `matchSlot.index < currentSlot.index`.
- **D2 — `draft` derives only on `--mode direct` with no `--phase`.** In `draft()` after `resolveDraftBlueprintContext` (which returns `undefined` for direct mode): when `input.mode === 'direct' && input.phase === undefined`, run `readEffectivePhaseSnapshot()` + the D1 lookup with `route = input.userOverlay?.route ?? input.existingHandoff?.route` (same precedence `applyPassThroughFields` uses for `route`). `earlier` → `resolvedInput = { ...input, mode: 'blueprint', blueprint: snapshot.blueprint, phase: match.phase.name, scope: match.phase.scope ?? undefined, phaseInputs: {} }`. `phaseInputs: {}` is the single-expression way to suppress the phase-input merge: `effectivePhaseInputs` returns `input.phaseInputs || ...`, and `{}` is truthy, so `createDraftHandoff` merges nothing (design correction: `page_mockups_path` et al. never enter a walk handoff). `current-or-later` → `throw` one shared-format refusal naming the phase. `none` → input untouched.
- **D3 — One refusal string, built in `handoff-route.ts`.** `walkSlotRefusal(phase: ParsedPhase): string` exported beside the lookup so `draft`'s thrown message and `runDir`'s `fail()` message are byte-identical except `gate-repairs.ts`'s own `fail()` prefix. Earlier-match exit for `runDir` is a separate message naming the phase to carry: `gate-repairs: walk handoff matches earlier repairs phase "<name>"; carry mode "blueprint" with phase "<name>"` (exact wording flexible; test asserts exit 1 + the phase name, not full text — lesson 2026-09-30: assert meaning, not prose).
- **D4 — `runDir` consults the lookup only on the direct branch.** After `resolveHandoffPhaseDetailed`: `resolved` → existing `repairs_with !== undefined` check. `unavailable` with `handoff.mode !== 'blueprint'` → D1 lookup on a fresh `readEffectivePhaseSnapshot()`; `earlier` → `fail(D3 message)` exit 1; `current-or-later` → `fail()` with the same refusal `draft` throws; `none` → print `NOT_REPAIRS_GATE`, exit 0. Any other status or a `mode: 'blueprint'` handoff → `fail(resolution.reason)` as today. Blueprint-mode behavior unchanged.
- **D5 — `validateResolvedTarget` accepts the finished state.** When `state.phase === 'completed'`, skip the saved-phase/indexed-name tuple check and set `expectedNextIndex = phases.length` so every resolved target lands on the `requestedSlotIndex < expectedSlotIndex` "Returning to phase" allow. Other frontmatter shapes unchanged (`phase: completed` without index or with an in-range index falls through to today's logic — out of scope).
- **D6 — Runbook edits in `mini-blueprint-plan.md`.** (a) "Plan Walking": add the rule that every walk phase handoff is drafted through `handoff-resolver.ts draft --mode direct`, except the "Design Request Walk", which keeps its own "Walk rules" in `admin-design-mini-blueprint/SKILL.md`. (b) "Plan Walking" checkpoint line: for review phases, replace "auto-advances after deterministic verification passes" with a pointer to `parallel.md` "Repair Lane" closing on a fresh run that writes `repairs: []`, never `advance-phase.ts`; name no round bound (repair-round-bound owns that). (c) No edits to `admin-mini-blueprint/SKILL.md` or `admin-design-mini-blueprint/SKILL.md` (design exclusions).
- **D7 — Fixtures.** New committed dir `.claude/hooks/tests/fixtures/walk-gates/`: `handoff-83a62e88.json` (byte copy of Buffalo `.spec/workspaces/website/orchestrator/handoffs/83a62e88-…json`, client review text cut from `objective`, `route: "render"` kept), `findings-render-fail.json` (route `development-render-verify`, verdict `fail`, one `rendered_review` finding + `gate_handoff_id`/`blueprint`/`output_dir` placeholders filled by the test), `state-site-client-review.md` + `state-completed.md` (blueprint `website/local-business-website`, `mode: blueprint`, `blueprint_bindings: {}`, `selected_extension_ids: []`; completed fixture carries `phase: completed` + `current_phase_index` computed from `blueprintPhaseCount` at test time). States are also writable inline by tests (no requirement they come from files; fixture file preferred for the two reuse cases).
- **D8 — Test files.** One new file `.claude/hooks/tests/walk-gates-carry-phase.test.ts` plus one case extending `handoff-resolver.test.ts` only if cleaner in place (prefer the new file for all new behavior). Runbook assertions live in `mini-blueprint-entry.test.ts` (it already owns runbook text proofs, one case added). New file uses `createScratchRepo` (symlinked `.claude` → real blueprint/skill files load) for spawned CLI tests and `createTempProjectRoot` + `seedWorkspaceState` for in-process `draft()`/`validatePhaseSequence`/`validateHandoffSchema` calls; spawned `pretool-skill.ts`/`posttool-skill.ts`/`subagentstop-skill.ts` mirror `gate-runs-outside-hooks.test.ts`'s `forkDispatch` pattern (main transcript + fork transcript + success log).

## Read-first paths

- `issues/.../walk-gates-carry-phase/brief.md`, `design.md` (authoritative)
- `.claude/hooks/infrastructure/handoff-route.ts` — lookup home, `resolveHandoffPhaseDetailed`
- `.claude/hooks/infrastructure/handoff-resolver.ts` — `draft`, `resolveDraftBlueprintContext`, `resolveDraftIdentity`, `resolveExplicitPhaseIdentity`, `effectivePhaseInputs`, `createDraftHandoff`, `applyPassThroughFields`, `parseCliArgs`
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `runDir`, `gateRunDir`, `emit`, `write-findings`
- `.claude/hooks/validation/validate-phase-sequence.ts` — `validateResolvedTarget`, `getCurrentPhaseIndex`, `validateSlotPosition`
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase`, `computePhaseSlots`, `getSlotForPhaseIndex`, `readEffectivePhaseSnapshot`, `phaseAdmitsSkill`
- `.claude/hooks/posttool/posttool-core.ts` — `checkedProgression` (out-of-slot → `refused`, no state.md write)
- `.claude/hooks/posttool/posttool-skill.ts` + `.claude/hooks/posttool/skill-completion.ts` — completion entry
- `.claude/hooks/pretool/pretool-skill.ts` — admission path
- `.claude/skills/_shared/scripts/batch-lane.ts` `repair`, `.claude/skills/_shared/scripts/batch-size-fit.ts` `batchHandoffJson` (emits `mode: 'blueprint'` repair handoffs)
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — runbook edit site
- `.claude/workflow/orchestrator/parallel.md` § "Repair Lane" — close-rule pointer target
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` § "Design Request Walk" — exception context (not edited)
- `.claude/workspaces/website/blueprints/local-business-website.md` — real fixture blueprint (`development-render-verify`: skill `test-verify`, route `render`, `repairs_with: dev-assemble-batch`, index 44; `site-client-review` index 55)
- `.claude/hooks/tests/gate-repairs-adapter.test.ts`, `handoff-resolver.test.ts`, `gate-runs-outside-hooks.test.ts`, `mini-blueprint-entry.test.ts`, `tests/harness/{scratch-repo,state-fixtures,temp-project-root}.ts` — harness patterns
- `learnings/LESSONS.md` — applied: `bun test` needs `./` prefix (L63); spec-root fixtures qualify blueprint names `website/<name>` (L46); ad-hoc multi-file runs can hit an env race — retry solo/`--isolate` (L222); assert behavior not prose (L135)
- Buffalo handoff source (read-only, copied once): `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/workspaces/website/orchestrator/handoffs/83a62e88-296e-49a5-959b-26033cff9dfe.json`

## Needed interfaces

- `resolveWalkRepairsPhaseMatch(carrier, read)` — D1, new export from `handoff-route.ts`; callers: `handoff-resolver.ts draft`, `gate-repairs.ts runDir`.
- `walkSlotRefusal(phase)` — D3, new export same file; both callers reuse it.
- Existing, unchanged: `readEffectivePhaseSnapshot`, `computePhaseSlots`, `getSlotForPhaseIndex`, `phaseAdmitsSkill`, `resolveHandoffPhaseDetailed`, `validatePhaseSequence`, `validateHandoffSchema`/`createHandoffValidationContext`, `bindDispatchAgent`, hook entry points `pretool-skill.ts`/`posttool-skill.ts`/`subagentstop-skill.ts`, `batch-lane.ts repair`, `gate-repairs.ts {run-dir,write-findings,emit}`.

## File/criterion checklist and waves

Every wave holds one unit — the changes form one coupled change set (shared lookup feeds both call sites; tests and runbook land with it). **Serial-solo run**: A implements the plan itself, no workers.

- **U1 — product + runbook + fixtures + tests (one commit chain: tests first, then product).**
  - Owns: `.claude/hooks/infrastructure/handoff-route.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/skills/_shared/scripts/gate-repairs.ts`, `.claude/hooks/validation/validate-phase-sequence.ts`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`, `.claude/hooks/tests/walk-gates-carry-phase.test.ts` (new), `.claude/hooks/tests/mini-blueprint-entry.test.ts` (one added case), `.claude/hooks/tests/fixtures/walk-gates/` (new).
  - Shared test resource: none (all fixtures committed, scratch/temp roots are per-test).
  - Depends on: nothing.
  - Covers all 7 criteria in one test file (plus the runbook case in `mini-blueprint-entry.test.ts`).

### Criterion → test → proof map

| # | Test (in `walk-gates-carry-phase.test.ts` unless noted) | Proof command | Boundary | Failure it catches |
|---|---|---|---|---|
| 1 | Spawned `bun handoff-resolver.ts draft test-verify --mode direct --overlay <file>` against scratch state seeded `site-client-review` + `blueprint_bindings: {}` → assert `draft_handoff.mode==='blueprint'`, `blueprint==='website/local-business-website'`, `phase==='development-render-verify'`, `scope==='render'`, `inputs` deep-equals overlay inputs (no `page_mockups_path`). Then spawned `gate-repairs.ts run-dir <written handoff>` prints the run dir; `write-findings < stdin` + `emit` print `WRITTEN`; `batch-lane.ts repair` emits `dev-assemble-batch` handoffs; each passes `validateHandoffSchema` + `validatePhaseSequence` under `inScratch`. | `akrogon run-check --name walk-gates-tests -- bun test ./.claude/hooks/tests/walk-gates-carry-phase.test.ts` | drafted handoff JSON → live validators → emitted repair handoffs | derivation missing, wrong identity fields, injected phase inputs, run-dir not accepting the derived handoff, repair handoffs failing admission |
| 2 | Two distinct drafted walk handoffs through spawned `pretool-skill` (admission) → spawned `posttool-skill` forked receipt (bind via `persistForkedSkillReceipt`) → `writeSuccessLog` + spawned `subagentstop-skill` (completion) → `run-dir`/`write-findings`/`emit`; assert each hook exits 0, both `.hook-state.json` records `bound`, both `completed_at` set, `state.md` byte-unchanged per run. | same command | spawned real hooks end to end | admission/bind/completion refusal on an earlier-phase blueprint handoff, second-run regressions |
| 3 | Byte-compare workspace `state.md` before/after the criterion-2 completion run; assert identical. | same command | `state.md` bytes | `checkedProgression` writing on an out-of-slot completion |
| 4 | Same draft + repair handoffs under `phase: completed` fixture (`current_phase_index = phases.length`): identity identical to criterion 1; `validatePhaseSequence` allows handoff + repair handoffs; `validateHandoffSchema` allows. | same command | validator + lookup under finished state | `validateResolvedTarget` blocking `completed`, lookup mis-slotting the finished state |
| 5 | Spawned draft `--mode direct` no `--phase` under (a) state at `development-render-verify` → exit 1 naming `development-render-verify`; (b) state at `development-build-verify` (one slot later — lookup sees the same repairs phase at a later index) → same refusal; spawned draft `dev-build-astro` route `apply-change` → `draft_handoff.mode==='direct'`, no `blueprint`/`phase` keys. | same command | draft CLI exit + draft JSON | slot refusal missing/wrong, no-match wrongly deriving |
| 6 | Spawned `run-dir` on committed `handoff-83a62e88.json` fixture: under `site-client-review` state → exit 1 naming `development-render-verify`; under `development-render-verify` state and under `development-build-verify` state → exit 1 slot refusal; with no state file → `NOT_REPAIRS_GATE` exit 0. | same command | `run-dir` CLI exit code + output | direct-branch lookup absent, wrong branch selection, wrong refusal |
| 7 | New case in `mini-blueprint-entry.test.ts`: assert `mini-blueprint-plan.md` contains the `draft --mode direct` rule line, the Design Request Walk exception line, and the Repair Lane close rule; assert the old unqualified "auto-advances" claim is scoped/replaced for review phases. | `akrogon run-check --name walk-gates-runbook -- bun test ./.claude/hooks/tests/mini-blueprint-entry.test.ts` | runbook text presence (read, not executed) | missing/contradictory runbook rule |

Existing-regression proofs the brief names (criterion 5 tail): the resolver active-phase derivation cases and the two other touched surfaces keep their suites green:

- `akrogon run-check --name resolver-regression -- bun test ./.claude/hooks/tests/handoff-resolver.test.ts`
- `akrogon run-check --name gate-repairs-regression -- bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts`
- `akrogon run-check --name phase-seq-regression -- bun test ./.claude/hooks/tests/phase-sequence*.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts` (phase-sequence test filenames confirmed at implement time; fall back to the files covering `validate-phase-sequence.ts`)

Sizes: seconds each (all fixture-driven, no paid/model stages; standing-design: scripts decide the match and slot — mechanical behavior, real boundaries, no model-choice criteria in this leaf). Rerun trigger: any diff touching the owned files.

### Condition tracing (done-criteria conditions checked against decisions)

- "earlier than current slot" (D1): boundary = slot comparison inside `resolveWalkRepairsPhaseMatch`. Cases: current slot (criterion 5a — refused, shown red at planning by removing the `<` boundary → later matches derive), past every slot (`completed` — criterion 4), later-phase refusal (5b). Same-process: comparison happens inside the lookup in both callers.
- "unique match" (D1): criterion 5c (`dev-build-astro/apply-change` — zero matches) + the `test-verify` skill appearing in 5 `repairs_with` phases proves the route key disambiguates (a skill-only match would wrongly derive `foundation-data`/`writing`/`mockup-content`/`foundation-component`/`render`; the fixture state asserts `render` only). Red at planning: drop the route condition → test fails with ambiguous match.
- "no blueprint phase inputs injected" (D2): criterion 1 asserts `inputs` exactly equal overlay — catches the merge if `phaseInputs: {}` is dropped (red: `page_mockups_path` appears). Red at planning: remove `phaseInputs: {}` → assert failure.
- "only mode:direct + no --phase" (D2): existing resolver `--mode blueprint` tests (active-phase derivation) stay green — derivation must not fire on blueprint drafts; plus criterion 5b (dev-build-astro stays direct). Red: drop the mode guard → blueprint drafts hit the lookup and error/derive.
- "finished state admitted" (D5): criterion 4. Red at planning: revert the `phase === 'completed'` skip → validator blocks (out-of-range message).
- "same refusal draft prints" (D3/D4): criterion 6 asserts `run-dir`'s refusal text equals the thrown draft refusal (shared builder). Red: two message builders → assert mismatch.
- "state.md unchanged" (criterion 3): the completion run's state.md byte-compare; a write sneaking into the refused path fails it. Red at planning: add a state write in the refused path → assert fails (temporary edit discarded before commit).
- "two runs in sequence" (criterion 2): sequential hook runs — a stale dispatch record or claim leaking across runs fails the second admission/bind.

All red-at-planning temporary edits are tried, their failing output recorded below, and discarded before the test commit.

### Observed red at planning (check `walk-gates-tests` + `walk-gates-runbook`, this diff's tests)

- criterion 1: `derived mode` — spawned draft emits `mode: "direct"` with no `phase`/`blueprint`/`scope` (draft status RESOLVED; the overlay needed `<root>/website/dist` on disk, fixed).
- criteria 2+3: `handoff 1 derives blueprint mode` — derivation absent, the hook loop is never reached.
- criterion 4: `finished-state mode` — same derivation miss under `phase: completed`.
- criterion 5: draft exits 0 RESOLVED where the slot refusal is expected (both `development-render-verify` and `development-build-verify` states).
- criterion 6: `run-dir` exits 1 with the old `handoff mode "direct" is not "blueprint"` message instead of naming `development-render-verify`.
- criterion 7 (runbook case): `every walk phase handoff is drafted through draft --mode direct` — Plan Walking lacks the rule.

## Verification

- Per-criterion proofs: the `akrogon run-check` commands above (each new test shown red for the missing behavior first, output recorded beside its criterion below).
- Regressions: the three named regression commands.
- Merge-time: `checks.cheap` covers this diff (leaf adds no `merge_checks` requirement; none planned).

## Credentials

None. `readiness.yaml env_names: []`; no `Missing:` lines in `akrogon status walk-gates-carry-phase`.

## Notes for review

- Brief "fixture workspace in blueprint mode on `local-business-website`" reads as the workspace package `website` + blueprint name `website/local-business-website` (qualified form per lessons L46); `sameBlueprintIdentity` accepts either — the fixture uses the qualified form.
- The `--state` CLI flag on `draft` is parsed but unused by `draft()` today and stays unused; tests drive state through `seedWorkspaceState`/spawned env (`TAMDOMA_TEST_SPEC_ROOT`), the same seam every existing test uses.
- Design "returns one of three answers" maps to `{status:'earlier'|'current-or-later', phase} | {status:'none'}`; "no current slot" cases (null index, `completed`, past-end index) are folded into `earlier` by the D1 null-current-slot rule.
- `runDir`'s earlier-match message is intentionally not the slot refusal (it tells the operator what to carry); the current-or-later refusal is byte-identical to `draft`'s throw per design.
- Record/done-criteria proofs are mechanical (CLIs, validators, hook spawns). No model-choice criteria: the runbook criterion is a text-presence check of a rule the brief dictates.

## Implementation notes

- 2026-11-22 — In Plan Walking, keep normal log-based closure for direct reviews without a repairs phase. The design's “Cost restated” line says these reviews write no repair list, so only reviews that carry a repairs phase can use D6's Repair Lane closure.
