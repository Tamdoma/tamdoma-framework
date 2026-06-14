# Position

Codex recommends implementing the planning decision as a payload-first contract fix, not as a project-local remediation. The repo-local `issues/.scripts/lifecycle.ts` is useful as the live reference surface because it is byte-identical to both `init-issues` payload mirrors right now, but the actual implementation target is the two global payload copies and the two global `consult-issue` skill copies; the project copy stays out of scope by the approved planning non-goal. `issues/.scripts/lifecycle.ts`; `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`; `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`.

The implementation should make the lifecycle script canonical by construction in one pass: derive series leaf keys from physical artifacts, remove stored per-leaf `created`, validate prospective series state before every durable write, and update the self-test fixture around that new contract. `createSeriesState` currently accepts caller leaf keys and stamps one caller `created` value onto every leaf, while `assertSeriesMatchesPhysical` recomputes bare leaf keys from marker artifacts and compares per-leaf `created` to git first-add history. `issues/.scripts/lifecycle.ts`.

The one correction I would carry into implementation synthesis is that any instruction or checklist line for the new `createSeriesState` call must keep the series-level `created` parameter: `createSeriesState(execRoot, series, created, seedPath?)`. The planning synthesis states this correctly, but one Workstream 4 checklist line shortens the call too far; implementation should not repeat that typo into the global skill mirrors. `issues/open/series-state-integrity/planning/plan.md`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`.

# Recommended Direction

Implement in this order.

1. Update the payload type contract first. Change `SeriesLeafState` to carry only `phase`, make `parseSeriesLeaf` ignore legacy `created` keys, and change `seriesStateToYamlMap` to emit each leaf as `{ phase }`. This keeps legacy state readable while ensuring newly written state has no per-leaf timestamp drift surface. `issues/.scripts/lifecycle.ts`.

2. Rewrite `createSeriesState` around the validator's own physical truth. Drop the caller-supplied `leaves` array, derive bare leaf keys from `collectPhysicalArtifacts` under the series root, initialize every derived leaf to `P-draft`, call `assertSeriesMatchesPhysical(execRoot, config, nextState)` before `writeYaml`, then write and perform a small read-back assertion for series identity, phase shape, top-level `created`, and `seed_path`. `issues/.scripts/lifecycle.ts`.

3. Reorder both durable series phase writers before the write. `transitionSeriesLeaf` should build `nextState`, call `assertSeriesMatchesPhysical` on that in-memory state, and only then write `state.yaml`; `advanceSeriesLeafForApprovalRoot` should use the same pre-write structural guard and lose the dead post-write per-leaf `created` assertion. This directly closes the half-mutation path without broadening error handling. `issues/.scripts/lifecycle.ts`.

4. Rewrite the self-test fixture so it proves the new materialization shape instead of the old caller-leaf shape. The current self-test calls `createSeriesState(fixture.root, 'new-series', ['alpha', 'beta'], fixture.created)` without first creating `SERIES.md` or marker artifacts, which must fail after the fix; replace that lane with a real series root, `SERIES.md`, marker artifacts, and committed fixture files before calling `createSeriesState`. `issues/.scripts/lifecycle.ts`.

5. Add atomicity tests at the function level, not by swallowing CLI errors. Capture `state.yaml` bytes before a deliberately inconsistent physical/state setup, assert the transition throws, and assert the bytes are unchanged. Cover `transitionSeriesLeaf` as the original reproduction and `advanceSeriesLeafForApprovalRoot` because B3 forces that function to change anyway. `issues/.scripts/lifecycle.ts`.

6. Update the two `consult-issue` skill mirrors after the script contract is settled. The materialization sub-flow should create the series root, write `SERIES.md`, create every leaf issue root and file, and only then call `createSeriesState(execRoot, series, created, seedPath?)`; it should state that leaf identity is derived from the artifacts and no per-leaf `created` is stored. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`.

7. Verify the changed global payloads directly. Run each payload's `--self-test`, compare the two payload hashes, compare the two skill mirrors allowing only role-word differences, and run the repo's broader TypeScript check as a regression sweep. `package.json`; `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`; `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`.

# Risks

The biggest implementation risk is accidentally validating against files before they exist. Once `createSeriesState` self-validates, `SERIES.md` and every marker artifact have to exist first because `assertSeriesMatchesPhysical` reads `SERIES.md` and scans physical artifacts. `issues/.scripts/lifecycle.ts`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`.

The second risk is preserving old fixture assumptions. The current `createFixtureRepo` and self-test state include per-leaf `created`, and several assertions check that value survives transition. Those assertions must be rewritten to check phase preservation, top-level `created`, `seed_path`, and absence of emitted per-leaf `created` instead. `issues/.scripts/lifecycle.ts`.

The third risk is verification coverage for files outside the repo. `bun run hooks:typecheck` is still useful, but it is rooted in this repository; it should not be treated as the only proof for global payload files. Direct `bun <payload>/issues/.scripts/lifecycle.ts --self-test` runs in both mirrors are the primary verification. `package.json`.

The fourth risk is mirror drift. The two lifecycle payload mirrors are byte-identical today, and the implementation should preserve that exact equality after editing. The two `consult-issue` skill mirrors are not byte-identical by design, so their check should be scoped to the materialization text and allowed role swaps rather than a raw whole-file hash comparison. `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`; `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`.

# Simpler Alternative

The tempting smaller patch is to move `assertSeriesMatchesPhysical` before `writeYaml` in `transitionSeriesLeaf` and stop there. I do not recommend it. It would fix the visible half-mutation reproduction, but it would leave new series materialization non-canonical, leave per-leaf `created` as a commit-order drift surface, and leave the prompt instructions as a load-bearing source of lifecycle truth instead of making the script enforce its own contract. `issues/.scripts/lifecycle.ts`; `.claude/docs/reference-index.md`.

# Checklist

- [ ] Edit both `init-issues` lifecycle payload mirrors, not the project-local `issues/.scripts/lifecycle.ts` copy.
- [ ] Remove `created` from the `SeriesLeafState` interface and YAML writer output.
- [ ] Make `parseSeriesLeaf` accept legacy leaves that still contain `created`, while returning only `phase`.
- [ ] Remove the per-leaf `createdFor` comparison from `assertSeriesMatchesPhysical`; keep leaf-key, `SERIES.md` row, artifact-path, and marker-slug validation.
- [ ] Change `createSeriesState` to `createSeriesState(execRoot, series, created, seedPath?)`.
- [ ] Derive `createSeriesState` leaves from physical artifacts using the same artifact scan and bare-slug derivation as the validator.
- [ ] Validate the prospective `createSeriesState` state with `assertSeriesMatchesPhysical` before writing `state.yaml`.
- [ ] Reorder `transitionSeriesLeaf` so failed validation leaves `state.yaml` byte-unchanged.
- [ ] Replace `advanceSeriesLeafForApprovalRoot`'s post-write per-leaf `created` check with the same pre-write structural guard.
- [ ] Rewrite existing self-test assertions that expect per-leaf `created`.
- [ ] Add a self-test materialization fixture where `SERIES.md` and marker artifacts exist before `createSeriesState`.
- [ ] Add a multi-commit fixture proving no per-leaf `created` drift remains.
- [ ] Add byte-unchanged failed-guard checks for `transitionSeriesLeaf` and `advanceSeriesLeafForApprovalRoot`.
- [ ] Update both `consult-issue` skill mirrors so series materialization writes `SERIES.md` and leaf artifacts before `createSeriesState(execRoot, series, created, seedPath?)`.
- [ ] Run both payload `--self-test` commands.
- [ ] Confirm both payload mirrors are byte-identical after edits.
- [ ] Run `bun run hooks:typecheck` as the broad repo regression check.
- [ ] Confirm the project-local lifecycle script was not resynced or otherwise changed.

## Rebuttal Addendum

Claude's implementation position improves the execution plan in one important way: it turns the
planning forks into a dependency order. I agree with that correction. B3 has to land before the
new `createSeriesState` self-validation and before the approval-path structural guard, because
the current `assertSeriesMatchesPhysical` still calls `createdFor` for each leaf and that is the
only git-history-dependent part of the validator. Once per-leaf `created` is removed, the same
validator becomes a filesystem-and-`SERIES.md` consistency check that can safely run against
freshly materialized artifacts before a commit. `issues/.scripts/lifecycle.ts`.

I also agree that the implementation plan should explicitly say `createSeriesState` is not
currently exercised by the self-test. The existing fixture writes `issues/open/series/state.yaml`
directly, then later drives transitions against that prewritten state; that means Workstream 5 is
not just "update old assertions" but "add first real coverage for the constructor under repair."
Claude's proposed positive materialization test belongs in the synthesis. `issues/.scripts/lifecycle.ts`.

My one adjustment is to avoid making "self-test green after each" a hard implementation rule. B3
removes a type field that current self-test assertions still read, so the smallest coherent edit
is B3 plus the directly forced assertion rewrite, followed immediately by the constructor and
writer ordering changes. The synthesis should preserve Claude's order as a dependency graph, but
not require artificial intermediate commits or green states between edits that are intentionally
coupled. `issues/.scripts/lifecycle.ts`.

I also partly accept Claude's verification caution. The repo's `hooks:typecheck` is still a useful
broad regression sweep because `framework:verify` already wires the project-local lifecycle
self-test through package scripts, but it is not proof that the global payload mirrors typecheck
or execute. The implementation contract should continue to make the two payload `--self-test`
runs primary, then add any standalone payload typecheck only if the implementer confirms a
project-local command can check those files without introducing one-off tooling. `package.json`;
`C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`;
`C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`.

So my rebuttal is mostly a merge recommendation: take Claude's B3 -> A -> C sequencing, take the
explicit `createSeriesState` coverage gap, keep Codex's scope guard that only the payload mirrors
and skill mirrors are edited, and keep the corrected signature
`createSeriesState(execRoot, series, created, seedPath?)` visible anywhere the consult-issue
materialization instructions are updated. `issues/open/series-state-integrity/planning/plan.md`;
`C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`;
`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`.

## Addendum Log

- Initial independent implementation position written from the synthesized planning decision and live lifecycle/script grounding.
- Rebuttal addendum written against Claude's independent implementation position; accepted the B3-first sequencing and constructor-test gap, with guardrails on intermediate-green expectations and payload verification wording.
