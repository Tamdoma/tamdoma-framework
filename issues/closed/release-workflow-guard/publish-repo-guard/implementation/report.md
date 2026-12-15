# Implementation report: publish-repo-guard

Base: `4b52ec722031375af2ad37439643599850e8c64a` (origin/main at refresh)
Committed head: `3ba1df6bcf4fb63ddd799c42c74081e67881ae6a`

## Changed files

- `.github/workflows/release-branch.yml` (commit `3ba1df6bcf`): added `if: github.repository == 'Tamdoma/tamdoma-framework'` at job level on `publish`, so no step starts in any other repository. One line; nothing else in the workflow changed.
- `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts` (planning commit `4774b6db8f`, already on the branch at implement start): the `workflow-shape` section now asserts the parsed `jobs.publish.if` equals the whole expression. Not edited in this pass.

No docs: plan.md `## Docs` names none affected, and the diff makes no doc stale.

## Refreshes

Both refreshes fetched `origin main` and rebased; neither moved the branch.

- Before coding: prior head `4774b6db8f1682b732c60949ab65075cdf9bb8d5`, prior base `4b52ec722031375af2ad37439643599850e8c64a`; new head and new base identical. `AKROGON_BASE` from `akrogon config`: `4b52ec722031375af2ad37439643599850e8c64a`.
- After the last commit: prior head `3ba1df6bcf4fb63ddd799c42c74081e67881ae6a`, new head identical, base identical. No proof rerun was needed after this refresh because the head and inputs did not change.

## Proofs

### Criterion 1 (publish job starts only in `Tamdoma/tamdoma-framework`) and Criterion 2 (existing check fails without the condition, passes with it)

One proof serves both: the added `workflow-shape` assertion in the kept `release-strip.fixtures.ts` step, comparing parsed `jobs.publish.if` with the exact whole expression.

- Missing condition, red (planning, on base workflow): `akrogon run-check --name criteria-red -- bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts` exited 1 with `FAIL workflow-shape: publish job condition is not exactly ...: undefined`; other five sections passed. Log: `implementation/check-criteria-red-1797330095069-1036448.log` (recorded in plan.md).
- Wrong repository, red (this pass, deliberate break): the real condition was changed to `github.repository == 'Tamdoma/other-repository'` and `akrogon run-check --name wrong-repo-red -- bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts` exited 1 with `FAIL workflow-shape: publish job condition is not exactly ...: "github.repository == 'Tamdoma/other-repository'"`; the other five sections passed. Log: `implementation/check-wrong-repo-red-1797330152077-1042065.log`. The break was reverted before any further run; the working tree matched the committed head afterward.
- Real condition, green (this pass): after restoring the condition, `akrogon run-check --name criteria-green -- bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts` on head `3ba1df6bcf` exited 0; all six sections passed (`release-strip`, `reserved-entry-dropped`, `workflow-shape`, `builder-check`, `installed-copy-removed`, `hand-deleted-copy`), ending `release-strip-ok`. Wall time 0.5s. Log: `implementation/check-criteria-green-1797330156295-1044809.log`.

### Configured checks

`akrogon verify` on head `3ba1df6bcf4fb63ddd799c42c74081e67881ae6a`: green (exit 0, wall 13s). Setup log: `implementation/check-setup-1797330164267-1073971.log`. Cheap check log: `implementation/check-cheap-1797330174312-1073971.log`. No `merge_checks` were run by this seat.

## Known limitations and unverified criteria

None unverified at the level this leaf owns. GitHub's evaluation and job-skip semantics are not executed in-seat (per design.md and plan.md): the other-repository side rests on the recorded evaluator proof in `readiness.yaml` plus the exact-string assertion, and the chart door reads after the merge that the publish job ran and was not skipped on the first `release-branch` run on main. No full test suite was run while building (design.md, operator 2026-12-10); the configured `checks` ran through `akrogon verify` above.
