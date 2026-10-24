# Plan: blueprint-identity-match

## Decisions

- D1: `sameBlueprintIdentity` and its `blueprintFileKey` helper move verbatim from `validate-handoff-schema.ts` into `.claude/hooks/infrastructure/blueprint-resolution.ts`. `sameBlueprintIdentity` is exported; `blueprintFileKey` stays module-private. `blueprint-resolution.ts` gains `resolveRepoPathField` in its `./paths` import.
- D2 (design open question, answered): no import cycle. `paths.ts` re-exports `resolveRepoPathField` from `skills/_shared/libraries/repo-paths/index.ts`, which imports only `child_process`/`fs`/`path`; `frontmatter-utils` imports `js-yaml` and a type. Nothing in that graph imports `blueprint-resolution`.
- D3 (design open question, answered): every new call site runs where the workspace and `.claude/` are readable under the ambient repo root. `evaluateVerificationDisposition`/`processProgression` run inside `completeDispatch` at the dispatch's repo; `resolveHandoffPhaseDetailed` and the resolver run in-process or as a CLI in the target repo. `resolveBlueprint` reads only the ambient `repoRoot()`/`activeWorkspace()`; tests that exercise it under a synthetic root must bind `setRepoRootOverride`, not only `opts.repoRoot` (which binds `readEffectivePhases` but not `resolveBlueprint`).
- D4 (design open question, answered): resolved `unit-outcomes.json` needs no completion rerun. `evaluateAttempt` writes `unit-outcomes.json` inside `completeDispatch` before the verdict branch and independent of the progression verdict (skill-completion.ts:265). With identity passing, the same completion records each unit's real disposition and returns `passed`. Records already on disk as `unresolved` persist per `attempt_id` idempotency; a rerun under a new attempt id refreshes them — out of scope.
- D5: `blueprintMismatch` (posttool-core.ts, called at lines ~164 and ~328) calls `sameBlueprintIdentity` instead of `!==`, keeping the existing `emit('BLOCK', 'handoff-blueprint-mismatch', ...)` text. The `snapshotMismatch` comparison at posttool-core.ts:329 stays `!==`: both operands are workspace-state strings written by the same phase snapshot, never a handoff name form.
- D6: `resolveHandoffPhaseDetailed` (handoff-route.ts:62) calls `sameBlueprintIdentity`, keeping the `blueprint-mismatch` status and its existing reason text.
- D7: `resolveDraftBlueprintContext` (handoff-resolver.ts:626) calls `sameBlueprintIdentity`; `blueprintNamesMatch` is deleted.
- D8: the validator keeps its `handoff-blueprint-mismatch` error text and calls the imported rule; its local `sameBlueprintIdentity`/`blueprintFileKey` and the `resolveBlueprint` import are removed (`resolveRepoPathField` stays in use at lines ~786/981/1398/1478).
- D9: no new criterion-3 tests. `validate-handoff-schema.test.ts` already covers unresolvable qualified name, missing blueprint path, different resolvable blueprint, and identical strings (lines ~4546-4557). `verification-gates.test.ts` and the resolver CLI mismatch test cover resolvable-different refusal at posttool and resolver. `batch-scripts.test.ts` line ~767 covers an unresolvable `test-blueprint` against a real workspace blueprint at the spawned-validator boundary. Route gets one new mismatch assertion alongside its new equivalent-pair cases.
- D10: no doc is affected. `grep` finds no `.md` naming `sameBlueprintIdentity`, `blueprintNamesMatch`, or the identity rule; hooks docs do not document the helper (only `page-assembly-finalize.md`'s unrelated "do not branch on blueprint identity" instruction).
- D11 (noted residual, not widened): `handoff.blueprint === blueprint` record-keeping comparisons in `hook-state-checkpoint.ts` (lines ~649, ~671, ~947, ~991), `walk-receipt.ts` (~57), `residue-triage.ts` (~673) compare a stored handoff's blueprint against a state/gate name. The locked design's leaf architecture owns only the five named files; criterion 4's sweep covers blueprint identity comparisons (handoff-vs-workspace), and these record-vs-name strings are flagged here as a real open limitation for review rather than changed.
- D12: both `blueprintMismatch` call sites and `contextFromHandoff` (log-facts → `resolveHandoffRouteEntries` → `resolveHandoffPhaseDetailed`) inherit the rule; the criterion-1 test exercises the `completeDispatch` boundary end to end, so all three sites see the same fix.

## Read first

- `.claude/hooks/validation/validate-handoff-schema.ts:188-233` — the rule to move and its only call site.
- `.claude/hooks/infrastructure/blueprint-resolution.ts` — `resolveBlueprint` shape; the rule lands here.
- `.claude/hooks/posttool/posttool-core.ts:143-180,310-340` — `blueprintMismatch` and both call sites.
- `.claude/hooks/infrastructure/handoff-route.ts:43-99` — `resolveHandoffPhaseDetailed` strict comparison.
- `.claude/hooks/infrastructure/handoff-resolver.ts:65-66,619-633` — `blueprintNamesMatch` and `resolveDraftBlueprintContext`.
- `.claude/hooks/posttool/skill-completion.ts:255-400,950-1020` — `evaluateAttempt` ordering and `processVerifiedSkillCompletion` blueprint path.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `evaluateAttempt` inputs (handoff `inputs.manifest_path`, `work.items`, frontmatter `units` facts, non-empty unit artifacts).
- `.claude/hooks/tests/dispatch-outcome.test.ts` — `completeDispatch` fixture harness (`createTempProjectRoot`, `seedDispatch`, `writeBlueprintState`).
- `.claude/hooks/tests/handoff-route.test.ts` — `DUP_OPTS` temp root + `setRepoRootOverride`/`entriesFor` binding pattern.
- `.claude/hooks/tests/handoff-resolver.test.ts` — `setBlueprintState`/`seedWorkspaceState`/`restoreWorkspace` and the `draft` call shape.
- `.claude/hooks/tests/harness/state-fixtures.ts` — `seedWorkspaceState` writes root `workspace:` sentinel plus workspace `state.md`.

## Interfaces

- `export function sameBlueprintIdentity(handoffBlueprint: string, resolvedBlueprint: string): boolean` in `blueprint-resolution.ts` — semantics unchanged: equal strings pass; otherwise both must resolve to the same blueprint file path; unresolvable either side is a mismatch.
- `blueprintFileKey(ref)` — private, same file; repo-path fallback branch unchanged.

## Waves

All five source edits share the module-import seam and each other's correctness (a missed site silently keeps the bug), so they ship as one serial-solo unit; A implements directly with no workers.

- W1-U1 (owns: `.claude/hooks/infrastructure/blueprint-resolution.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/posttool/posttool-core.ts`, `.claude/hooks/infrastructure/handoff-route.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`): move the rule per D1, rewire the three call sites per D5-D7, delete `blueprintNamesMatch` and the validator's local copies per D7-D8.

Docs: no agent or human doc is affected (D10).

Tests already committed on the branch in this pass (741ab76f5, before product code) with `Test-Change` trailers for all three touched files: `.claude/hooks/tests/dispatch-outcome.test.ts`, `.claude/hooks/tests/handoff-route.test.ts`, `.claude/hooks/tests/handoff-resolver.test.ts`.

## Tests to add (committed before product code)

- `.claude/hooks/tests/dispatch-outcome.test.ts` — new test `qualified blueprint handoff passes progression and records units resolved` (DC1): seeds a manifest + non-empty unit artifact, a handoff naming `blueprint: global/test-bp` with `inputs.manifest_path` and `work.items: [u1]`, bare `blueprint: test-bp` state, a facts-format log (`result: DONE`, `coverage: complete`, `units` listing `u1` done with the artifact output); runs `completeDispatch`; asserts state advances to `phase: phase-b`, the completion notice is not `PROGRESSION_BLOCKED`, and `unit-outcomes.json` records `u1` `complete`.
- `.claude/hooks/tests/handoff-route.test.ts` — new `describe('blueprint identity')` (DC2, DC3): bare state + qualified carrier `global/handoff-route-dup-proof` resolves; bare state + repo-path carrier `.claude/workspaces/global/blueprints/handoff-route-dup-proof.md` resolves; qualified state `global/handoff-route-dup-proof` + bare carrier resolves. Each call binds `setRepoRootOverride(DUP_OPTS.repoRoot)` for `resolveBlueprint` per D3.
- `.claude/hooks/tests/handoff-resolver.test.ts` — new cases in the blueprint-identity area (DC2): workspace state with bare `local-business-website` (written directly under `.spec/workspaces/website/orchestrator/state.md` behind the `workspace: website` root sentinel, since `setBlueprintState` derives the workspace by splitting on `/`) + `draft` requesting `website/local-business-website` resolves; qualified state + repo-path request `.claude/workspaces/website/blueprints/local-business-website.md` resolves. `draft` inputs mirror the neighboring `local-business-website` cases (`skillName: 'dev-build-astro'`, phase `development-component-build`, scope `component-build`, `manifest: { required: [] }`, `dependencyRegistry`).

Existing tests proving criteria without changes: `validate-handoff-schema.test.ts` lines ~4535-4557 (repo-path/qualified pass, different + unresolvable refuse), `verification-gates.test.ts` `posttool blueprint mismatch` (resolvable-different stays blocked), resolver CLI mismatch test (line ~1767), `batch-scripts.test.ts` ~763-771 (unresolvable name refuses at the spawned validator).

## Done-criteria → observation

- DC1: qualified handoff vs bare state passes posttool progression, units resolved.
  - Test/command: `bun test ./.claude/hooks/tests/dispatch-outcome.test.ts`
  - Observes: `completeDispatch` at the posttool boundary on a real fixture workspace — before fix `blueprintMismatch` blocks (`PROGRESSION_BLOCKED`, no state advance); after, `phase: phase-b` is written, the unit record lands `complete`. Size: seconds. Rerun trigger: any edit under `.claude/hooks/posttool/` or `blueprint-resolution.ts`; `hooks:selftest` replays it.
- DC2: bare-vs-qualified and repo-path forms match at handoff-route and handoff-resolver.
  - Test/commands: `bun test ./.claude/hooks/tests/handoff-route.test.ts`, `bun test ./.claude/hooks/tests/handoff-resolver.test.ts`
  - Observes: `resolveHandoffPhaseDetailed` returns `resolved`/`blueprint-mismatch` per file identity; `draft` proceeds or throws `Handoff blueprint mismatch` per the same rule. Size: seconds (route file), minutes (resolver file — CLI `spawnSync` cases). Rerun trigger: edits to the four call-site files; `hooks:selftest` replays both.
- DC3: a different blueprint is still refused everywhere, including an unresolvable name; identical strings match.
  - Test/commands: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` (existing cases at ~4535-4557), `bun test ./.claude/hooks/tests/verification-gates.test.ts` (mismatch case), plus the new route mismatch case inside the DC2 describe. Observes: refusal status/error text at each site unchanged; `===` fast path still passes. Size: seconds to minutes (schema test file is large). Rerun trigger: same as DC2.
- DC4: `blueprintNamesMatch` and the local `sameBlueprintIdentity`/`blueprintFileKey` copies are gone; every handoff-vs-workspace blueprint identity comparison calls the one exported rule.
  - Command: `bun run hooks:typecheck` (import wiring, no dangling references) + `grep -rn 'blueprintNamesMatch\|blueprintFileKey' .claude/hooks --include='*.ts'` returning only `blueprint-resolution.ts`, inspected alongside the remaining `blueprint ===/!==` bookkeeping sites listed under D11 (same-source record names, not handoff-vs-workspace identity).
  - Observes: the deleted symbols no longer exist and the module compiles. Size: minutes (typecheck). Rerun trigger: edits under `.claude/hooks/`; `framework:verify:cheap` replays `hooks:typecheck` via `checks.cheap`.

## Design open questions answered

All three answered: D2 (no cycle — helper and rule move together), D3 (ambient-root readability at every site; tests bind `setRepoRootOverride` where `resolveBlueprint` must see a synthetic root), D4 (no completion rerun; `evaluateAttempt` precedes the verdict). No credential or `Missing:` env value is required — `akrogon status` shows `env_names: []`.

## Implementation notes

- 2026-10-22 check.repair: brief criterion 4 also requires the stored-handoff versus workspace comparisons in `latestCompletedPhaseRecord`, `deleteBlueprintPhaseRecords`, `reconcileChecked`, and `latestCompletedPhaseDispatch` to call the shared identity rule. These are additional consumers of the existing rule, not a change to the design's identity decision or exclusions.

## Red evidence recorded in this pass

- DC1: `akrogon run-check --name 'dc1-posttool-qualified-vs-bare' -- bun test ./.claude/hooks/tests/dispatch-outcome.test.ts` → `check dc1-posttool-qualified-vs-bare: 1`, log `implementation/check-dc1-posttool-qualified-vs-bare-1792696782577-2615220.log`. 20 pass, 1 fail: the new case lands `PROGRESSION_BLOCKED — handoff-blueprint-mismatch: handoff declares "global/test-bp" but active workspace resolves "test-bp"` — the #357 defect verbatim.
- DC2 (route): `akrogon run-check --name 'dc2-handoff-route-identity' -- bun test ./.claude/hooks/tests/handoff-route.test.ts` → `check dc2-handoff-route-identity: 1`, log `implementation/check-dc2-handoff-route-identity-1792696788088-2616117.log`. 16 pass, 3 fail: qualified-vs-bare, repo-path-vs-bare and bare-vs-qualified each get `blueprint-mismatch` (expected `resolved`); the unresolvable-name guard already passes.
- DC2 (resolver): `akrogon run-check --name 'dc2-resolver-identity' -- bun test ./.claude/hooks/tests/handoff-resolver.test.ts` → `check dc2-resolver-identity: 1`, log `implementation/check-dc2-resolver-identity-1792696792424-2616794.log`. 111 pass, 2 fail: `draft` throws `Handoff blueprint mismatch: requested "website/local-business-website" but active workspace resolves "local-business-website"` and the repo-path equivalent; the unresolvable-name guard already passes.
- DC3/DC4: covered by existing tests (D9) plus `hooks:typecheck` and the source inspection named under DC4; no new red is shown here because those cases already hold.

Tests committed on the branch before product code: `741ab76f5` with `Test-Change` trailers for all three touched test files.
