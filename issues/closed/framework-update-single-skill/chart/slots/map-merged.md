# Merged map: framework-update-single-skill

Attribution: (A) map-A, (B) map-B, (both) independent agreement.

## Agreed ground (both)
- One public skill `admin-factory-update`, script lane, no arguments by default; the four helper SKILL.md entry points retire; their scripts and fixtures move under the one skill unchanged where possible, root-artifact merger never rewritten.
- No nested Skill dispatch, no reconciliation fork, no handoff JSON, no handoff-resolver crossing; validate-handoff-schema.test.ts:1701-1707 provenance goes with it.
- One report. Missing `tamdomasource/release` halts, never falls back to main. Fixture topology rebuilt around the release publisher ancestry (fetchmerge test/run-fixtures.ts:642,710,787).
- All enumerations move in the same leaf: package.json:57-62,88; contracts-verify.ts:259-267; engine.test.ts:124; scan-skill-shape.test.ts:466-480; write-lane-reachability.test.ts:451-464; orchestrator.md:128; commands.md, getting-started.md, llm-context.md, architecture.md (lesson 2026-09-13 enumeration drift, lesson 2026-09-12 sibling doc scope).
- One issue, one leaf (B G1; A agrees).

## Q1 Runner shape (A F1, B Q1)
(A) one entry script `run-factory-update.ts` composing the moved modules, returning typed results with halt points; SKILL.md thin. (B) thin model wrapper over retained deterministic modules, model supplies only ambiguous decisions and operator confirmations. (both) deterministic first, the skill session is the only model. Merged recommendation: one entry script that runs every deterministic stage and stops at typed halts; the skill reads the result, asks the operator, reruns with the answer bound to the exact SHA pair. Difference is only whether the stages are one program or several invoked by prose; A recommends one program (fewer hand-typed git steps, fixture-testable end to end).

## Q2 Commit boundary (B Q2, new to A)
(B) today fetchmerge commits before delta/schema/reconciliation gates; version check needs commit objects (run-version-check.ts:110-111,161-172). Option A: resolve the merge, write-tree the resolved index, run every gate against that candidate tree, apply approved runtime edits, then one commit. Option B: keep commit-then-gate. (A) accepts A as the elegant boundary: a halt anywhere leaves a paused merge, recovery is one abort. Pitfalls (B): analyzers must accept tree endpoints, the two-tree diff must be pre..resolved-merge not pre..upstream, `.spec` is not in git so plan all workspace writes before writing any; detect an existing paused merge before starting; distinguish not-started / paused / committed-but-report-failed (B Q6). Dirty checkout (B Q4): require clean index and no mutable changes on paths the updater writes, including protected roots; never auto-stash; recheck inputs before applying.

## Q3 Consumer-owned trees (B Q3, new to A)
(B) release removes issues/ from the tree with main as parent, so a consumer that inherited unmodified issue files gets clean deletions that never reach the conflict list; conflict-only `ours` (fetchmerge SKILL.md:48-52) misses them; git can overwrite ignored files. Option A: ownership as a merge-result invariant: pre-update tracked `.spec/**` and `issues/**` content restored after merge, upstream additions into those namespaces rejected, ignored files never overwritten (`--no-overwrite-ignore`). Option B: conflict-only. (A) agrees A; notes the intended case (consumer inherited the framework's issue records) actually wants those files gone, so the invariant must be "consumer's own tracked content is kept", which is exactly what the pre-update tree gives.

## Q4 Reconciliation contract (A F2, B Q5)
(both) the fork goes. (B) code does body skill-rename repair only (run-reconcile.ts:229-232,260-278); SKILL.md:186-210 promises phase-table rebuild, timestamps, reset/revision blocks; blueprint-only renumbering triggers reconciliation that repairs nothing; CLI writes repaired workspaces even when other buckets block (:592-606). Option A: implement the full set-wide plan in code (remaining-phase tables, annotations, reset/revision validation, metadata) with a field-level plan applied only when no blocker remains. Option B: keep body-renames-only and drop the prose promises. (A) recommends A; rename pairing "unambiguous 1:1" is computable from the two-tree diff, everything else is MANUAL ATTENTION output.

## Q5 Operator prompts (A F3)
(A) keep: committed-only AT_RISK confirm, unbumped-schema confirm, major-schema decisions. Fold minor show-diff-confirm into report (upstream schema already merged at that point). Drop origin URL prompt: report as setup error. (B P4) keep patch/minor/major and unbumped gates; ask what runtime updates a confirmed schema change authorizes; do not read a major bump as permission to rewrite `.spec`. Merged: keep four gates, minor becomes report-only, origin prompt dropped; the answer to "what does schema sync apply" is: version evidence and gates only, no data migration exists in code (run-version-check.ts).

## Q6 Standalone entry points (A F4)
(A) delete all four folders; expose the divergence check as `--check` (risk verdict, no merge). (B P2/P3) keep remote fetch-URL verification, keep NOT_DETERMINED blocking for unrelated histories, do not add onboarding here. Merged: `--check` flag, no other entry points.

## Q7 Transition for consumers on the old wrapper (B Q7, new to A)
(B) the installed old factory-update invokes helper paths after the merge; the merge deletes them; a consumer's first update after this lands fails after the commit, and a rerun sees upstream as ancestor and reports no-op without reconciling. Option A: the new skill accepts an optional explicit range `admin-factory-update <pre_sha> <post_sha>` that runs the post-merge gates only, and the leaf documents the one-time procedure; fixture proves old-layout to new-layout adoption. Option B: forwarding shims at the old names for one release. (A) recommends A: no shims, one documented rerun.

## Pitfalls carried (B P1-P7, A)
Release excludes issues/ from the tree not history; fetch URL of an existing `tamdomasource` verified, not trusted; unrelated histories stay NOT_DETERMINED; workspaces can go live between analysis and write, recheck bytes; legacy-log migration and exclusive log creation are tested responsibilities bound to the old identity (run-reconcile.ts:304,341-353,593-626), new report identity must keep old logs; any `.claude/skills/**` edit is structural (run-delta-scan.ts:40-56), keep conservative; lockfile regenerated once with `--ignore-scripts`.

## Acceptance shape (B G3)
Composed-command fixtures on a disposable consumer: clean update and already-current repeat; exact SHA pinned when remote moves; committed-only overlap asks once, mutable overlap halts before merge; protected roots preserved, lock regen with --ignore-scripts, failure leaves no commit; prior-main to release deletion/conflict/ignored collisions preserve consumer content; schema decline and live workspace leave no commit and no partial repair; completed workspace untouched; old-updater to new-updater adoption, halted retry, missing release, no-origin.
