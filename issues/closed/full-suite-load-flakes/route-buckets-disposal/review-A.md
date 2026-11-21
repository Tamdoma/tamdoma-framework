# Review A: route-buckets-disposal

check.review, slot A, 2026-11-19. Base `f491e9678f308cae631c51e3f430026684ea8f06`. Reviewed head `88daca154d899bf1b935c07bb040cdcf24f3d918`.

## Scope checked

- Diff touches only `.claude/skills/dev-build-emdash/test/route-buckets.test.ts`, the design's single Owned path. `served-rest-routes.test.ts` and `add-offer-sitemap.test.ts` are untouched (design exclusion).
- `git diff -w` shows the five case bodies unchanged apart from indentation. Every expectation and deadline (60 / 300 / 180 / 180 / 300 s) is as at base. The changes are the `afterEach`, `trackScratch` and `scratchParents` removal, one `removeFixtureCopy`, and a `try/finally` per case (plan D1, D2, D3).
- Removal sits inside each awaited test callback after the awaited body, not at module scope (D2). It covers `path.dirname(projectDir)`, the same `mkdtemp` root the old hook removed (`helpers/index.ts:24`).
- No hook, retry or timeout raise was added, which satisfies the merge-gate rule.
- Trailer: one `Test-Change:` line for the changed test file, single-line, cites the brief's What, and states no expectation changed. That matches the diff.
- No `AREA.md` in the diff. No doc describes route-buckets teardown (plan grep). No documented behavior changed.

## Verification evidence

All proofs in `implementation/report.md` ran on `88daca15`, after the only commit to the file.

- Criterion 1: the base throttled run has a case-2 hook timeout (`check-c1-base-throttled-15-…3284256.log`). The head throttled run passes 5/5 with junit `failures="0"` (`check-c1-head-throttled-15-…3405689.log`). The unthrottled `bun run test:emdash-routes` at head passes 15/15 (`check-c1-head-unthrottled-script-…3426559.log`).
- Criterion 2: the head run has 2 pass and 3 assertion failures (`check-c2-head-assert-fail-…3402567.log`). The listing check exits 0 on an empty `TMPDIR` (`check-c2-head-empty-check-…3405251.log`). The planning violation edit showed that same check red (`check-c2-violation-empty-check-…3358574.log`).
- `akrogon verify` on `88daca15` is green.

## Findings

- **Nit N1:** `cp` is imported from `node:fs/promises` at line 2 but unused. It was already unused at base. It has no runtime consequence and is outside the leaf's scope, which is removal only. It would become a Fix if a lint or typecheck in `checks` flagged unused imports, and verify is green today.

## Verdict

`nits`
