# Review B: content-quality-report-dir

Base: 819b4bc6f29fd3080161a20baa854c0e7fc02811
Reviewed head: 9a117e1f2 (branch `content-quality-report-dir`)

## Scope reviewed

- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (+21/-10)
- `.claude/skills/test-content-quality/test/run-fixtures.ts` (+285)

## Verification evidence

- `bun run test:content-quality` — 68 cases PASS including six new: `absolute-report-dir-derived`, `spec-rooted-cli-derived`, `explicit-report-dir-respected`, `trailing-slash-nested-derived`, `quarantine-derived-halt`, `quarantine-derived-validation-failure`.
- `bun run hooks:parity` — 17 pass, 0 fail. `bun run contracts:verify` — ok (three pre-existing warnings in `test-audit-backlink-portfolio`, unrelated).
- `git status` clean post-commit; no `home/` at worktree root; no `issues/` files on branch.
- `grep "split('/')"` — absent from derivation path.
- Doc surfaces (`SKILL.md:77`, `kit/quickref.md:21-22`) already document the intended absolute derived path; no doc updates owed.

## Criteria check

1. One exported `deriveReportDir` used by both resolvers; split-and-join gone — met.
2. New cases assert on disk and in logged `report_json_path`/`report_md_path` for absolute and spec-rooted roots, explicit `report_dir`, trailing slash, nested dir; `home/` absence asserted at worktree root and sandbox — met. The absolute-root case is fail-first: pre-fix code produced a relative path, so the equality assertion fails on the old code.
3. Quarantine case triggers `ValidatorHalt` (`EMPTY_SKIP_REASON`) after handoff load, asserts the derived dir renamed to `08-content-quality.failed.<timestamp>` under the absolute parent (one sibling, original gone); ordinary em-dash failure exits 1 with report in the derived dir and no `.failed` sibling — met.
4. All pre-existing cases pass; only `.temp/test-content-quality/` touched — met.

## Findings

None. Tests exercise real processes and the filesystem; no mocks of the unit under test. No `AREA.md` files in the diff.

## Verdict

ready
