# backlog-and-leaves Q2 notes, slot A (2026-11-14, HEAD c511720e62)

## Evidence

- Under check-shape's Taken config (scratch, 2026-11-14): 76 errors in 19 files: setup-core.ts 30, `_shared/scripts/batch-lane.ts` 11, `inject-context.ts` 7, `inject-schema-facts.ts` 4, `integrations/_internal/registry.ts` 3 (by import), `predeploy-dilutor-swap.ts` 3, `dev-build-emdash/scripts/write-profile.ts` 3, `network-plan.ts` 3, `extract-template-family.ts` 2, and ten files with 1 each (one is the `@babel/traverse` TS7016 the new devDependency targets).
- Open leaves (`akrogon status`, 2026-11-14T09:37Z): website-url-blocks/block-changes (merged), emdash-routes (implement; owns `dev-build-emdash/scripts/lib/route-families.ts`, not a failing file). `deployed-dilutor-swap` is closed (`issues/closed/live-dilutor-repair/deployed-dilutor-swap`), so map M12's collision is gone.
- Chains: `framework:verify:rest-d` names `test:migrate-deploy-workers:typecheck`; `test:redirect-continuity` (package.json line 41) names `test:redirect-continuity:tsc`. `ahrefs:typecheck` is in no chain.
- `@types/babel__traverse` 7.28.0 is the latest on the public npm registry (`npm view`, 2026-11-14T09:37Z); installed `@babel/traverse` is 7.29.0.

## Pick: one leaf

One leaf `skills-tsconfig` owns: the 76 fixes at their source, `tsconfig.skills.json` per check-shape Taken, `skills:typecheck` becoming `tsc --noEmit -p tsconfig.skills.json`, deletion of the two merge-only scripts (and their chain entries) and of `ahrefs:typecheck` with `tsconfig.ahrefs.json`, the `@types/babel__traverse` devDependency, and the lesson retirement (LESSONS.md line and `Applied` in the history file).

Reason: the fixes have no observable outcome until the config exists; the config cannot pass until the fixes exist. Landing both in one diff removes the window where new errors reach main between a fix leaf and a switch leaf (map P6, C), and removes a blocked-by. 76 errors in 19 files is one implementer's work. Cost: one larger diff across about 12 skills; review reads more files.

## Rejected

- Fixes leaf, then switch leaf (blocked-by): the fix leaf's done-criterion would need the switch's config to prove anything, so it either builds the config itself (then it is the one leaf) or proves with a scratch config (a second record). New errors arriving between the two merges land on the switch leaf anyway.
- Cluster fix leaves plus a wiring leaf: parallel speed for about 75 mechanical errors does not pay for four leaves, four reviews and a blocked-by fan-in; each cluster leaf has the same no-observable-outcome problem.

## Pitfalls

- Type fixes change behavior (a TS18048 fix adds a branch): binding decision, fix at the source, narrow with a real check, cast only at a parsed outside shape, no silent fallback; existing skill tests in the destination's checks stay green.
- A leaf merging between charting and the switch adds new errors: the leaf runs the check on its rebased head and fixes what it finds under the same rule; no exclusion list.
- `@types/babel__traverse` 7.28 against traverse 7.29 may not fit the cast at `verify-secret-env-index-shared.ts` line 44: the leaf fixes the call site to the real types.
- The lesson retirement belongs to this leaf (map M14): it owns the complete stop (the list goes), so a retirement criterion names the history path.

## Questions

- None material beyond Q2.
