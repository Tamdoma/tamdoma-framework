# Implementation Plan - Remove Legacy Handoff Constraints

## Inherited Intent Snapshot

- Requested change: Delete the deprecated `constraints?: unknown` field from `handoff-v1` as if it had never existed - TypeScript types, the two `@deprecated` JSDoc blocks, the `OVERLAY_KEYS` entry, the two resolver copy lanes, and the three orchestrator docs that mention it. No new validator branch, no new rejection error code, no new test scaffold around the absent field, no narrowing of the `HandoffObject` open `[key: string]: unknown` index signature.
- Execution outcome sought: `operator_invariant_refs[]` is the only resolver-populated forward-binding contract surface on `handoff-v1`. The framework reads as though the `constraints` field never existed. The change lands as one routine deprecation-completion commit on the worktree branch with no broadcast.
- Why this implementation matters now: Planning synthesis confirmed (via operator clarification) that no consumer ever authored `constraints`. The deprecation was preserved out of caution rather than need. The dead field advertises a phantom contract no validator enforces and no human ever used - precisely the kind of complexity worth removing cleanly so the schema, the resolver, and the docs all tell the same story.
- Constraints and exclusions: Do not change `operator_invariant_refs[]` shape, the `INV-N` schema, the `artifact-presence` / `artifact-matrix` recipe set, or any other resolver behavior. Do not add a new validator error or hard-rejection branch in `validate-handoff-schema.ts`. Do not add a new regression test for the absent field. Do not narrow the `HandoffObject` open `[key: string]: unknown` index signature at `.claude/hooks/types/contracts.ts:126` - that signature governs unrelated forward-compatibility for other top-level keys and is out of scope. Do not introduce a runtime feature flag, env var, or migration shim. Do not edit unrelated `constraints` hits across the repo (see `## Regression Checklist` for the durable classification rule).
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This issue is a pure deletion - the simplest possible shape.
- Execution trigger: Planning synthesis approved and issue root advanced through implementation consult to `I-ready-remove-legacy-handoff-constraints`.

## Implementation Scope

Six hook-source sites, three orchestrator-doc lines, and two temporary-repository harness seed additions land as one cohesive change:

- `.claude/hooks/types/contracts.ts`:
  - Lines 96-99: `@deprecated` JSDoc block + `constraints?: unknown` field on `HandoffObject`. Delete both as one unit.
  - Lines 178-181: `@deprecated` JSDoc block + `constraints?: unknown` field on `UserOverlay`. Delete both as one unit.
  - Line 126: open `[key: string]: unknown` index signature on `HandoffObject` - **preserve unchanged**.
- `.claude/hooks/infrastructure/handoff-resolver.ts`:
  - Lines 60-70: remove `'constraints'` from `OVERLAY_KEYS`. Leave ordering and trailing-comma style of remaining keys unchanged.
  - Line 229: delete `if (overlay.constraints !== undefined) draft.constraints = overlay.constraints;` (overlay copy lane).
  - Line 333: delete `if (existing.constraints !== undefined) draftHandoff.constraints = existing.constraints;` (existing-handoff copy lane).
- `.claude/hooks/validation/validate-handoff-schema.ts`: **unchanged**. No new error code, no new branch. Confirmed zero existing `constraints` references during planning grounding.
- `.claude/workflow/orchestrator/handoff-schema.md`:
  - Line 95: delete the deprecated-compatibility paragraph along with its surrounding blank line. Do not replace with a "removed in vX.Y" sentence.
- `.claude/workflow/orchestrator/handoff-drafting.md`:
  - Line 62: delete the `` `constraints` `` bullet from the `## User Overlay` allowed-top-level-keys list.
- `.claude/workflow/orchestrator/input-resolution.md`:
  - Line 67: rewrite the inline allowed-keys prose to drop `constraints` while preserving sentence shape. The list becomes `objective`, `inputs`, `outputs`, `libraries`, `fidelity_sources`, `work`, `options`, and `delta`.
- `.claude/hooks/tests/test-workspace-pathing-migration.ts`:
  - Seed the canonical `.claude/schemas/operator-invariant.schema.yaml` into the fake temporary framework root before import-sensitive handoff validation runs.
- `.claude/hooks/tests/test-workspace-state-scoping.ts`:
  - Seed the canonical `.claude/schemas/operator-invariant.schema.yaml` into the fake temporary framework root before importing hook infrastructure that loads operator invariants.

## Non-Goals

- No change to `operator_invariant_refs[]` shape, propagation semantics, supersession rules, or workspace-scoping behavior.
- No change to `INV-N.md` declaration shape, recipe kinds, or `.claude/schemas/operator-invariant.schema.yaml`.
- No change to `verify/invariant-adherence` behavior.
- No new validator error code, no new hard-rejection branch in `validate-handoff-schema.ts`, no new regression test specifically for the absent field. The deletion is silent.
- No narrowing of the `HandoffObject` open `[key: string]: unknown` index signature at `.claude/hooks/types/contracts.ts:126`.
- No new feature flag, env var, runtime opt-in, or migration shim.
- No blueprint-side migration sweep beyond what the grep audit surfaces.
- No edits to unrelated `constraints` hits (input-manifest `one_of` constraints, browser-pack scope constraints, writing-quality constraints, component-input constraints, issue-series `constraints_and_exclusions` fixture text). See `## Regression Checklist` for the durable classification rule.
- No `cast-broadcast-framework-update` payload. No separate changelog block in the orchestrator docs.

## Deliverables

- The six hook-source deletions, three orchestrator-doc deletions, and two harness seed additions described in `## Implementation Scope`, landing as one routine deprecation-completion commit on the worktree branch.
- A clean repo-wide grep result: no remaining reference under `.claude/hooks/`, `.claude/workflow/`, or `.claude/docs/` that names the handoff `constraints` field after the durable classification rule is applied.
- Green `bun run hooks:typecheck` and `bun run hooks:verify` runs on the change, with the existing operator-invariant test suite (`.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`, `.claude/hooks/tests/test-handoff-resolver.ts`) passing unchanged.
- Focused green runs for `.claude/hooks/tests/test-workspace-pathing-migration.ts` and `.claude/hooks/tests/test-workspace-state-scoping.ts`, proving the fake temporary repositories now include the schema required by the operator-invariant loader.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. For this issue the lowest-complexity shape is the issue: a pure deletion with no new code, no new test, and no new validator branch. If during execution an instinct arises to "harden" the absent field (add a hard-rejection error, add a regression test for the rejection, narrow the open index signature, add a deprecation-removal changelog block), treat it as scope creep and stop. The operator override is on record: no consumer ever authored `constraints`, so defensive scaffolding around an empty threat is the wrong shape.

## Risks

1. **Implementer adds a hard-rejection branch out of caution** - medium probability if the implementer skims the `handoff-constraint-propagation` predecessor commit (`dac31b9f`) and assumes symmetry. Mitigation: this brief and both consultant files explicitly forbid it and cite the operator override.
2. **Implementer narrows the `HandoffObject` open `[key: string]: unknown` index signature in the same pass** - low probability, high blast radius. Would break unrelated forward-compatibility for any new top-level handoff key. Mitigation: `## Non-Goals` and `## Implementation Scope` both call out preservation explicitly; the verification step diffs the index signature line.
3. **`@deprecated` JSDoc block orphaned without its field** - low probability but trivially avoidable. Mitigation: the deletion is specified as one unit per typed-field (`## Implementation Scope` names lines 96-99 and 178-181, not just the field lines).
4. **Doc sweep over-reaches into unrelated `constraints` hits** - low probability with the cached classification + durable rule. Mitigation: `## Regression Checklist` enumerates the unrelated-hit files as a verification cross-check and binds the implementer to the durable rule, not to the file list alone.
5. **Stray `constraints` value in existing handoff JSON on disk** - low probability, no behavior change. The `HandoffObject` open index signature accepts the field silently; with the resolver copy lanes gone, a stray value lands only in the source JSON and is never propagated into a new draft. This is the intended "as-if-never-existed" behavior the operator confirmed. No mitigation required.
6. **Resolver regression for `applyPassThroughFields` invariant** - very low probability. The function's invariant is "copy declared overlay keys onto the draft"; removing one key from both the allowlist and the copy lane keeps the invariant intact. The existing operator-invariant test suite exercises the resolver and will catch a structural regression.

## Ordered Execution Structure

The six code edits and three doc edits land in one commit. The order below is the recommended working sequence to keep the intermediate state TypeScript-coherent; it is not a sequence of separate commits.

### Step 1 - Delete the two resolver copy lanes

- `.claude/hooks/infrastructure/handoff-resolver.ts:229` - delete `if (overlay.constraints !== undefined) draft.constraints = overlay.constraints;`
- `.claude/hooks/infrastructure/handoff-resolver.ts:333` - delete `if (existing.constraints !== undefined) draftHandoff.constraints = existing.constraints;`

Rationale for ordering this first: deleting the resolver assignments before the typed field removes the only consumers of `draft.constraints` / `draftHandoff.constraints`, so the subsequent type-field deletion does not pass through an intermediate TypeScript-error state.

### Step 2 - Remove `'constraints'` from `OVERLAY_KEYS`

- `.claude/hooks/infrastructure/handoff-resolver.ts:60-70` - delete the `'constraints'` element. Leave ordering and trailing-comma style of remaining keys unchanged.

This deletion immediately tightens `validateUserOverlayShape()` because `UserOverlay` does not carry an open index signature; any overlay still authoring `constraints` will throw `Unknown overlay top-level key: constraints` from the existing validator. This is the intended emergent behavior - no new test is added for it.

### Step 3 - Delete the typed fields and their `@deprecated` JSDoc blocks

- `.claude/hooks/types/contracts.ts:96-99` - delete the `@deprecated` JSDoc block and the `constraints?: unknown` line from `HandoffObject` as one unit.
- `.claude/hooks/types/contracts.ts:178-181` - delete the `@deprecated` JSDoc block and the `constraints?: unknown` line from `UserOverlay` as one unit.

### Step 4 - Preserve the open index signature

- `.claude/hooks/types/contracts.ts:126` - confirm `[key: string]: unknown` on `HandoffObject` is unchanged. This is a no-op verification step, not an edit.

### Step 5 - Delete the orchestrator doc references

- `.claude/workflow/orchestrator/handoff-schema.md:95` - delete the deprecated-compatibility paragraph and the blank line that owns it. Do not introduce a "removed in vX.Y" sentence.
- `.claude/workflow/orchestrator/handoff-drafting.md:62` - delete the `` `constraints` `` bullet from the `## User Overlay` allowed-top-level-keys list.
- `.claude/workflow/orchestrator/input-resolution.md:67` - rewrite the inline allowed-keys list to drop `constraints` while preserving sentence shape. Final list: `objective`, `inputs`, `outputs`, `libraries`, `fidelity_sources`, `work`, `options`, and `delta`.
- Post-rewrite, count the keys in the rewritten sentence and confirm exactly eight remain. A miscount that drops `delta` or `options` along with `constraints` would silently corrupt the allowed-overlay-keys docstring.

### Step 6 - Confirm `validate-handoff-schema.ts` is unchanged

- Diff the file against `HEAD` and confirm zero modifications. No new error code, no new rejection branch.

### Step 7 - Fixture inspection

- Inspect `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt`; confirm the `constraints` hits are humanizer "cumulative-signal constraints," not the handoff field. Do not modify the fixture.

### Step 8 - Repo-wide grep sweep (PowerShell-safe)

- Run `rg --hidden -n "constraints" .claude .spec package.json --glob "!issues/**"`.
- Run `rg --hidden -n "constraints" . --glob "tsconfig*.json" --glob "!issues/**"`. The two-grep form avoids the Windows-PowerShell `os error 123` that a bare `tsconfig*.json` operand triggers in rg.
- For each remaining hit, apply the durable classification rule from `## Regression Checklist`.

### Step 9 - Verification

- Confirm `package.json` lists both `hooks:typecheck` and `hooks:verify` scripts.
- Run `bun run hooks:typecheck`; confirm zero new errors and zero changes to other files' diagnostics.
- Run `bun run hooks:verify`; confirm the existing operator-invariant test suite passes unchanged.
- Inspect `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts` and `.claude/hooks/tests/test-handoff-resolver.ts` for compile fallout from the type-field deletions; do not add a new absent-field test.
- Confirm `.claude/docs/reference-index.md` requires no update (the purpose strings for the touched files do not advertise the deprecated passthrough).

### Step 10 - Pre-commit diff-stat sanity check (scoped to implementation payload plus harness repair)

- Run `git diff --stat HEAD -- .claude/hooks .claude/workflow` and confirm changes appear in exactly seven files: `.claude/hooks/types/contracts.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/tests/test-workspace-pathing-migration.ts`, `.claude/hooks/tests/test-workspace-state-scoping.ts`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/handoff-drafting.md`, and `.claude/workflow/orchestrator/input-resolution.md`. The path scope `.claude/hooks .claude/workflow` isolates the implementation payload from legitimate consult-worktree `issues/` activity that may exist outside the payload. Any eighth code or orchestrator-doc file under those scoped paths is a scope violation - revert before commit.
- Confirm `.claude/hooks/types/contracts.ts:126` open `[key: string]: unknown` index signature is unchanged within the diff.
- Confirm `.claude/hooks/validation/validate-handoff-schema.ts` does not appear in the diff.

### Step 11 - Commit

- One routine deprecation-completion commit on the worktree branch. No broadcast, no separate changelog block in the orchestrator docs.

## Review Addendum

- Last review date: 2026-05-23
- Checked by agent: Codex
- Checker LLM: GPT-5 (Codex session)
- Addendum authored by: Codex
- Issue state: `I-ready-remove-legacy-handoff-constraints` (implementation commit pending)
- Summary: Codex QA re-check found no code findings. The seven-file implementation payload matches the updated scope, preserves the handoff open index signature, leaves `validate-handoff-schema.ts` unchanged, and keeps the harness repair explicitly in scope by operator decision.

### Fix Checklist

- [x] Operator decided to keep the harness-repair expansion (`.claude/hooks/tests/test-workspace-pathing-migration.ts` +4 lines, `.claude/hooks/tests/test-workspace-state-scoping.ts` +5 lines) inside this implementation pass.
  - [x] Independent verification: with both test-file changes stashed, `bun .claude/hooks/tests/test-workspace-pathing-migration.ts` and `bun .claude/hooks/tests/test-workspace-state-scoping.ts` fail with `ENOENT: ... \.claude\schemas\operator-invariant.schema.yaml` at `operator-invariants.ts:59`. The deletion does not touch `operator-invariants.ts`, so the harness bug pre-existed this issue.
  - [x] Option A (in-scope expansion): update `## Implementation Scope` to name the two test files, update `## Ordered Execution Structure` Step 10 and the `## Regression Checklist` `git diff --stat` line to expect seven files, append an `## Addendum Log` entry recording the planning gap (the original plan asserted `[x] bun run hooks:verify returns zero failures` before a confirmed green baseline), then commit.
  - [x] Option B (out-of-scope, split): rejected by operator decision.
- [x] Replace the now-false 5-file diff-stat row in `## Regression Checklist` with the seven-file expected payload.
- [x] Codex QA re-check found no additional required code fixes.
- [ ] Land the implementation commit on the worktree branch so the issue can advance `I-ready -> C-ready` for the next check pass.

### Verified clean (7-file payload)

- [x] `.claude/hooks/types/contracts.ts:96-99` (HandoffObject `@deprecated` JSDoc + `constraints?: unknown` field) deleted as one unit.
- [x] `.claude/hooks/types/contracts.ts:178-181` (UserOverlay `@deprecated` JSDoc + `constraints?: unknown` field) deleted as one unit.
- [x] `.claude/hooks/types/contracts.ts:126` open `[key: string]: unknown` index signature unchanged (absent from diff).
- [x] `.claude/hooks/infrastructure/handoff-resolver.ts`: `'constraints'` removed from `OVERLAY_KEYS`; both copy lanes (lines 229 and 333 in the pre-edit file) deleted; surrounding ordering and trailing-comma style preserved.
- [x] `.claude/hooks/tests/test-workspace-pathing-migration.ts`: temporary framework root now seeds `.claude/schemas/operator-invariant.schema.yaml` before import-sensitive validation.
- [x] `.claude/hooks/tests/test-workspace-state-scoping.ts`: temporary framework root now seeds `.claude/schemas/operator-invariant.schema.yaml` before hook infrastructure imports.
- [x] `.claude/workflow/orchestrator/handoff-drafting.md`: `` `constraints` `` bullet removed from the User Overlay allowed-keys list with no tombstone.
- [x] `.claude/workflow/orchestrator/handoff-schema.md`: deprecated-compatibility paragraph plus surrounding blank line removed with no "removed in vX.Y" tombstone.
- [x] `.claude/workflow/orchestrator/input-resolution.md`: rewritten allowed-keys sentence carries exactly eight keys (`objective`, `inputs`, `outputs`, `libraries`, `fidelity_sources`, `work`, `options`, `delta`).
- [x] `.claude/hooks/validation/validate-handoff-schema.ts` unchanged (absent from diff).
- [x] `bun run hooks:typecheck` green.
- [x] `bun run hooks:verify` green.
- [x] PowerShell-safe two-grep sweep returns zero remaining handoff `constraints`-field references under `.claude` after applying the durable classification rule.

### Synthesis history (moved here for the review record)

Implementation synthesis 2026-05-23: both consultants converged on every structural decision in their independent positions and their owned rebuttal addendums, including the operator-invoked rebuttal-of-rebuttal pass. The synthesis adopted five merged refinements: (1) Codex's `.claude/docs/concepts.md` vocabulary anchor for *why* `constraints` is removable; (2) Claude's resolver-copy-lanes-first ordered execution sequence with TS-coherence rationale; (3) Claude's JSDoc-plus-typed-field unit deletion at `.claude/hooks/types/contracts.ts:96-99` and `:178-181`; (4) Claude's key-count check on `.claude/workflow/orchestrator/input-resolution.md:67`; (5) Claude's pre-commit diff-stat sanity check path-scoped per Codex's rebuttal-of-rebuttal to `git diff --stat HEAD -- .claude/hooks .claude/workflow`. The pure-deletion posture (no new validator branch, no new test for the absent field, no narrowing of the open index signature) is preserved in the brief; the present review confirms the payload itself honored that posture - the test-file expansion is unrelated harness repair, not absent-field defensiveness.

## Regression Checklist

### Preservation invariants (must not regress)

- [x] `operator_invariant_refs[]` shape, propagation semantics, supersession rules, and workspace-scoping behavior are unchanged.
- [x] `INV-N.md` declaration shape and recipe kinds (`artifact-presence`, `artifact-matrix`) are unchanged.
- [x] `.claude/schemas/operator-invariant.schema.yaml` is unchanged.
- [x] `verify/invariant-adherence` behavior is unchanged.
- [x] `validate-handoff-schema.ts` is unchanged - no new error code, no new branch.
- [x] `HandoffObject` open `[key: string]: unknown` index signature at `.claude/hooks/types/contracts.ts:126` is unchanged.
- [x] No new test file or test case is added for `constraints`.

### Repo-wide grep sweep

- [x] `rg --hidden -n "constraints" .claude .spec package.json --glob "!issues/**"` returns no remaining reference to the handoff `constraints` field after classification.
- [x] `rg --hidden -n "constraints" . --glob "tsconfig*.json" --glob "!issues/**"` returns no remaining reference to the handoff `constraints` field after classification.

### Durable classification rule for remaining hits

Delete only hits that make `constraints` a legal handoff or `user_overlay` surface. Classify the following as non-handoff references and leave them untouched:

- ordinary English uses of the word "constraints"
- input-manifest `one_of` constraints
- browser-pack scope constraints
- writing-quality constraints
- component-input constraints
- issue-series `constraints_and_exclusions` fixture text

### Cached enumeration of expected unrelated hits (starting list - verify against the rule)

- `.claude/workflow/orchestrator/startup.md` - project constraints in operator interviews
- `.claude/workflow/orchestrator/domain-routing.md` - scope constraints in domain routing
- `.claude/workflow/orchestrator/craftsmanship.md` - writing-quality constraints
- `.claude/workflow/orchestrator/input-manifest.md` - input-manifest `one_of` constraints
- `.claude/docs/input-manifests.md` - input-manifest `one_of` constraints
- `.claude/docs/browser-pack-authoring.md` - browser-pack scope constraints
- `.claude/docs/creating-components.md` - component-input constraints
- `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt` - humanizer "cumulative-signal constraints"

The list is a starting point. The durable rule supersedes the list; classify by semantic role, not by file membership.

### Build and test surface

- [x] `package.json` lists both `hooks:typecheck` and `hooks:verify` scripts.
- [x] `bun run hooks:typecheck` returns zero errors.
- [x] `bun run hooks:verify` returns zero failures; the existing operator-invariant test suite passes unchanged.
- [x] `git diff --stat HEAD -- .claude/hooks .claude/workflow` shows changes in exactly seven files: `.claude/hooks/types/contracts.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/tests/test-workspace-pathing-migration.ts`, `.claude/hooks/tests/test-workspace-state-scoping.ts`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/handoff-drafting.md`, and `.claude/workflow/orchestrator/input-resolution.md`. The path-scoped form isolates the implementation payload from legitimate consult-worktree `issues/` activity; the two harness files are included by operator decision after the independent review found the pre-existing temp-repo schema blocker.
- [x] `.claude/hooks/types/contracts.ts:126` open `[key: string]: unknown` index signature is unchanged in the diff.
- [x] `.claude/hooks/validation/validate-handoff-schema.ts` does not appear in the diff.
- [x] Post-rewrite, exactly eight keys remain in `.claude/workflow/orchestrator/input-resolution.md:67` (`objective`, `inputs`, `outputs`, `libraries`, `fidelity_sources`, `work`, `options`, `delta`).
- [x] `.claude/docs/reference-index.md` requires no update (purpose strings for the touched files do not change).

## Rollout Notes

- One commit on the worktree branch. Conventional shape: a routine deprecation-completion commit, not a feature commit. Suggested commit subject form mirrors recent worktree-branch commits (e.g., `feat(remove-legacy-handoff-constraints): finalize changes` per the convention shown in `git log` on this branch). The implementation phase's commit-message subject is the implementer's call; the brief does not lock the wording.
- No `cast-broadcast-framework-update` payload. No separate changelog block in the orchestrator docs. The doc surfaces are themselves the changelog because they now read as if `constraints` never existed.
- The merge-time audit (`tamdoma-merge-issue`) re-runs `.claude/docs/reference-index.md` per its anchor map to confirm no doc purpose strings drifted; no pre-merge reference-index edit is expected from this implementation.

## Done Means

- One commit on the worktree branch with the typed-field deletions (both `HandoffObject` and `UserOverlay`, including the two `@deprecated` JSDoc blocks), the two resolver copy-lane deletions, the `OVERLAY_KEYS` entry deletion, the three orchestrator doc updates, and the two temporary-repository harness seed additions.
- No new test file or test case for `constraints`. The existing operator-invariant test suite (`test-validate-handoff-schema-invariants.ts`, `test-handoff-resolver.ts`) is the verification surface and passes unchanged.
- No remaining `constraints` reference under `.claude/hooks/`, `.claude/workflow/`, or `.claude/docs/` that names the handoff field, verified by the two PowerShell-safe `rg --hidden` greps and the durable classification rule.
- `bun run hooks:typecheck` and `bun run hooks:verify` both green on the change.
- `.claude/hooks/types/contracts.ts:126` open `[key: string]: unknown` index signature unchanged.
- `validate-handoff-schema.ts` unchanged.
- Issue advances from `I-ready-remove-legacy-handoff-constraints` to `C-ready-remove-legacy-handoff-constraints` after the implementation commit lands. Synthesis advances the root from `I-synth` to `I-ready` in both checkouts.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` - the consumer of `operator_invariant_refs[]` that must continue to pass after the removal; inherited anchor from planning grounding.

### Documentation

- `.claude/docs/reference-index.md` - inherited anchor from planning grounding; consulted to confirm the touched files' purpose strings do not advertise the deprecated passthrough and therefore require no reference-index edit.
- `.claude/docs/llm-context.md` - vocabulary anchor for `operator_invariant_refs[]` and forward-binding contracts; inherited from planning.
- `.claude/docs/framework-overview.md` - vocabulary anchor for the resolver and validator lanes; inherited from planning.
- `.claude/docs/concepts.md` - vocabulary anchor for forward-binding invariants and resolver ownership; grounds *why* `constraints` is removable (operator invariants are workspace-scoped `INV-N.md` declarations propagated through resolver-owned `operator_invariant_refs[]`, not authored through `user_overlay`). Carried forward from Codex's independent position framing.

### Workflow

- `.claude/workflow/orchestrator/handoff-schema.md` - declares the `handoff-v1` field set, the compatibility line targeted for removal, and the `operator_invariant_refs[]` resolver-ownership contract.
- `.claude/workflow/orchestrator/handoff-drafting.md` - declares the allowed `user_overlay` top-level keys including the `constraints` entry to be removed.
- `.claude/workflow/orchestrator/input-resolution.md` - prose mirror of the allowed-overlay-keys list.

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- None consulted during the implementation grounding pass.

## Doc/Code Tensions

None observed during the implementation grounding pass. The planning synthesis already reconciled the script-name fuzz (`framework:verify` -> `bun run hooks:typecheck` and `bun run hooks:verify`) and the PowerShell-rg operand fuzz (bare `tsconfig*.json` -> `--glob "tsconfig*.json"`). The three orchestrator docs and the three hook surfaces agree that `constraints` is a deprecated passthrough scheduled for removal.

## Addendum Log

- 2026-05-23 - Implementation scaffold created alongside planning brief. Awaiting planning synthesis before execution detail is written.
- 2026-05-23 - Implementation brief populated from the synthesized `planning/plan.md` after planning synthesis was approved and the issue advanced from `P-synth` to `I-draft` in both checkouts. Inherited intent snapshot, scope, non-goals, deliverables, risks, ordered execution structure, regression checklist, rollout notes, and done means all derive from the planning decision; no new content was introduced beyond ordering the execution steps for TypeScript coherence and lifting the durable classification rule into a dedicated `## Regression Checklist` sub-block. No framework docs consulted this turn beyond the inherited planning anchors.
- 2026-05-23 - Implementation synthesis merged both consultant independent positions plus their owned rebuttal addendums (including the operator-invoked rebuttal-of-rebuttal from Claude and the matching deeper-debate sub-section from Codex). No real fork remained; convergence on every structural decision. Merged refinements: Codex's `.claude/docs/concepts.md` anchor added to `## Framework Anchors`; Claude's TS-coherent resolver-first ordering preserved in `## Ordered Execution Structure`; JSDoc-plus-typed-field unit deletion preserved at Step 3; key-count check on `input-resolution.md:67` added to Step 5 and `## Regression Checklist`; diff-stat sanity check tightened per Codex's rebuttal-of-rebuttal to path-scope the diff to the implementation payload (`.claude/hooks .claude/workflow`) and surfaced as Step 10 in `## Ordered Execution Structure`; bun script existence check folded into Step 9; durable classification rule labeled the contract with the cached file list labeled the starting point. Scaffold-state risk from Codex's original independent position recorded as resolved by the prior plan-migration pass and dropped from the forward-carrying risk set. Issue advances from `I-synth` to `I-ready` in both checkouts. No framework docs read this turn beyond the issue artifacts.
- 2026-05-23 - Harness blocker repaired after implementation verification: `.claude/hooks/tests/test-workspace-pathing-migration.ts` and `.claude/hooks/tests/test-workspace-state-scoping.ts` now seed the canonical operator-invariant schema into their temporary fake repos before importing handoff validation. Both focused tests pass and `bun run hooks:verify` returns zero failures.
- 2026-05-23 - Independent check-issue pass (Claude) against on-disk implementation (uncommitted). Verified the 5-file deletion payload is clean and exactly faithful to `## Implementation Scope`; `bun run hooks:typecheck` green; PowerShell-safe two-grep sweep returns zero remaining handoff `constraints`-field references under `.claude` after the durable classification rule. Flagged one scope-violation finding: the two test-file modifications added for harness repair were not in the planned scope and are forbidden by `## Ordered Execution Structure` Step 10. Independently verified the harness bug pre-exists this issue by stashing the seed lines and reproducing the same `ENOENT operator-invariant.schema.yaml` failure at `operator-invariants.ts:59` - a code path the deletion does not touch. Refreshed `## Review Addendum` with the proper checker-owned shape (replacing Codex's preemptive QA self-clearance); unchecked the now-false 5-file diff-stat row in `## Regression Checklist`. Issue state stays at `I-ready` because no implementation commit has landed; the contract has no `I-ready -> C-fix` transition and `C-ready` only follows an implementation commit. No issue-root rename applied this pass.
- 2026-05-23 - Operator kept the harness repair inside this implementation pass. Updated `## Implementation Scope`, `## Ordered Execution Structure`, `## Review Addendum`, `## Regression Checklist`, and `## Done Means` from the original five-file payload to the seven-file payload that includes the two temporary-repository test harness seed additions. This resolves the independent review finding without reverting the harness fix and records the planning gap: the earlier green `hooks:verify` expectation depended on a fake-repo schema fixture that was not present before this repair.
- 2026-05-23 - QA review pass (Codex, GPT-5 Codex session) against the seven-file on-disk implementation. No code findings. Re-verified focused workspace-pathing migration tests (10 passed, 0 failed), focused workspace-state-scoping tests (11 passed, 0 failed), `bun run hooks:typecheck`, `bun run hooks:verify`, the PowerShell-safe `constraints` grep classification, unchanged `validate-handoff-schema.ts`, preserved `HandoffObject` open `[key: string]: unknown` signature, and seven-file scoped diff-stat. Refreshed `## Review Addendum` checker identity fields and checklist wording only; issue state remains `I-ready` until the implementation commit lands.
