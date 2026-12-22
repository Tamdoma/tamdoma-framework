# Implementation report: shared-root-edit

Base: `e7a086156c658913721901f583da110d08e43545` (origin/main at every refresh; fetch showed no movement, so no rebase was needed and `AKROGON_BASE` stayed that value).
Head: `853bce80dd9e551c315917f7e622ac2ee349d0ff`

Commits on the leaf branch:

- `627f4372d2` Add shared-root promotion tests (planning commit, pre-existing at pass start)
- `b0a94db57b` Finish shared-root declarations in place in promotion
- `853bce80dd` Add test-census reason for shared-root promotion tests

## Changed files and reasons

- `.claude/hooks/infrastructure/shared-promotion.ts`: `promoteSharedDeliverableForHandoff` now recognizes a shared declaration (effective ownership shared and `deliverable_dir` naming `.spec/shared/deliverables/<category>/<name>/` or a folder under it) through the private `deriveSharedDeclarationRoots` helper beside `deriveSharedDeliverableRoots`, which returns the same canonical roots shape from one shared segment parse (`parseDeliverableSegments`, `canonicalDeliverableRoots`). The new private `finishSharedDeclaration` returns already promoted only when the shared root exists, its `promotion.yaml` names this workspace's local root, `localEntriesOutsideRel` and `localSubtreeHoldsOutput` find no local payload or strays (root `promoted-to.txt`/`promotion.yaml` stay bookkeeping), and every collected obligation is present under the shared root; it then repairs the marker with `writeForwardingMarker`. Every other state refuses naming both roots (no active workspace names the missing workspace and the shared root), moves nothing, writes no marker, and never names `Non-canonical shared deliverable path` or the archive script. Workspace-spelling behavior, `deriveSharedDeliverableRoots`, verification and checkpoint derivation are unchanged.
- `.claude/hooks/infrastructure/deliverable-verification.ts`: exported `outputRootsOf` so the shared-declaration obligation check resolves relative declared outputs against the handoff's `inputs.output_path`/`output_dir` exactly as verification does (gap decision G2). `sharedObligationSatisfied` additionally counts a candidate only when its verification-resolved path lies under the shared root, so a same-named repo-root file never satisfies a relative output (criterion 4). No verification behavior changed.
- `.claude/test-growth/shared-root-edit.md`: test-census reason naming `.claude/hooks` for the +473 test lines the planning commit added, after `akrogon verify` went red on `check:test-census` (see below).

No test files were written or edited in this pass; the kept steps came from the planning commit.

## Docs check

Searched tracked docs, skills and comments (excluding tests, fixtures and history) for `Non-canonical shared deliverable`, `promoteSharedDeliverableForHandoff`, `shared-promotion`, `archive-unrecorded-shared-root`, `deriveSharedDeliverableRoots` and `promoted-to`. No false statement about the changed behavior was found and no listing page lacks a new entry point: the only prose hits (`.claude/docs/system-diagrams.md`, `integrations/seo-spider/docs/test-guide.md`, `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` promotion-granularity note) describe workspace-spelling promotion, which is unchanged, and `docs/reference-index.md` and the `design-create-design-system` skill carry no shared-promotion entry to correct. No AREA.md covers this file.

## Commands and proof results

Setup for dependency-using proofs ran under the config setup lock (`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, no changes).

1. Working tree before the criterion 6 break, then committed as `b0a94db57b`:
   `akrogon run-check --name impl-green -- sh -c '<setup> && bun run hooks:typecheck; bun test --timeout=10000 --isolate ./.claude/hooks/tests/shared-promotion.test.ts ./.claude/hooks/tests/promotion-recheck.test.ts; bun recorded-run.ts <worktree>'`
   Result: typecheck exit 0, `84 pass 0 fail`, recorded run `recorded-run: criterion1 holds`.
   `check impl-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-promotion-path/shared-root-edit/implementation/check-impl-green-1797633756859-3979514.log`
2. Criterion 6 deliberate break (widen `deriveSharedDeliverableRoots` to the shared spelling, run, revert before committing): exactly the archive step went red, all other 83 tests stayed green.
   `tests-exit:1`, `(fail) shared declaration archive refuses over an existing unrecorded shared root and leaves its bytes`, `Expected: 1 Received: 0` with output `archived: .spec/shared/archived-deliverables/design/tokens-...`. The break was reverted in full; the committed diff contains none of it.
   `check criterion6-break: 0 .../check-criterion6-break-1797633774238-3983818.log` (the wrapper echoed after the test run, so its own exit was 0; the kept log records `tests-exit:1` and the 83 pass / 1 fail summary above).
3. Committed head `b0a94db57b`, after the implement-end refresh (base unchanged):
   `akrogon run-check --name impl-green-committed -- sh -c 'bun test --timeout=10000 --isolate ./.claude/hooks/tests/shared-promotion.test.ts ./.claude/hooks/tests/promotion-recheck.test.ts; bun recorded-run.ts <worktree>'`
   Result: `84 pass 0 fail` (568 expect calls, 11.01s), recorded run exit 0.
   `check impl-green-committed: 0 .../check-impl-green-committed-1797633808707-3989762.log`
4. `akrogon verify` on `b0a94db57b`: red, only `check:test-census` (`test census rose +473 line(s) since e7a086156c with no reason file under .claude/test-growth/ in this diff`); every other cheap sub-check passed. Fixed by commit `853bce80dd` above.
   `verify cheap: 1 .../check-cheap-1797633820928-3994164.log`, `verify leaf b0a94db57bd0ada73bedf581fb45280fb7e839b2: red`
5. `akrogon verify` on `853bce80dd9e551c315917f7e622ac2ee349d0ff`: green.
   `verify setup: 0 .../check-setup-1797633835812-3996881.log`, `verify cheap: 0 .../check-cheap-1797633844411-3996881.log`, `verify leaf 853bce80dd9e551c315917f7e622ac2ee349d0ff: green`

Criterion proofs, all on commit `b0a94db57b` unless noted (the `853bce80dd` commit adds only the census reason file, which no proof exercises, so the green above stands for the head):

- Criterion 1: recorded run in command 3 printed `disposition: finalize-ready`, `promote: {attempted:true, promoted:false, alreadyPromoted:true, ...}` with no error, `marker: "promoted-to: .spec/shared/deliverables/design/design-system/\n"`, `shared bytes unchanged: true`, `record unchanged: true`, `recorded-run: criterion1 holds`. On base the same script printed the `Non-canonical shared deliverable path` refusal (planning red run).
- Criterion 2: kept step `shared declaration targeted recheck finishes a dispatch blocked by the path refusal` passes (real `recheck-completion.ts --step design-create-design-system` subprocess, exit 0, step recorded passed).
- Criterion 3: kept step `shared declaration nested under the shared root finishes already promoted and leaves sibling folders unchanged` passes.
- Criterion 4: kept step `shared declaration missing a relative output under the shared root refuses even when the repo root holds that name` passes.
- Criterion 5: kept steps for local payload, stray beside the nested subtree, missing shared root, absent/unreadable/foreign record, missing declared output, bookkeeping-only success and no active workspace all pass; each refusal names both roots, moves nothing, and names neither the archive script nor the path refusal.
- Criterion 6: kept archive step passes on the head and went red under the deliberate break in command 2; `deriveSharedDeliverableRoots` is unchanged in the committed diff.
- Criterion 7: the kept workspace-spelling cases in both files (first promotion, root and subtree replacement, cut-off repair, already-promoted reruns) pass unchanged in command 3.

## Limitations

None known. No criterion is unverified, no paid session ran, and no merge checks were run outside `akrogon verify`.
