# Sub-brief U5 (check.fix): offer runners — fail-fast repair + audit, F2/F4

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-site-build-u5` (detached at `7044eeaf6`).
Leaf folder: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-site-build/`.
Context: review-B.md Fix F2 (remaining) + F4 offer rows. Repair to brief criteria, never weaken them.

## 1. Goal

The four `dev-build-astro/test/offer-*/run-fixtures.ts` runners use `assert()` → `process.exit(1)` inside case loops: a failing case hides every later case. The brief requires owned runners to report every failure, and each changed runner needs a two-failure meta-test. Separately, F4 asks for the substantive audit of these runners: `wireOfferForms` (in offer-forms) is a test-local model asserting a doc contract — it may legitimately serve as the named "test-local copy" replacement proof (design Q1) ONLY if the verdict names the doc contract it mirrors (`DOC_CONTRACTS` greps exist for that purpose) or the row is `open`.

## 2. Acceptance criteria

1. Each of the four runners aggregates: iterate all cases, print `[FAIL] <case>: <msg>` per failing case, exit 1 at the end if any; preserve the `[PASS]`/assert semantics otherwise (DOC_CONTRACTS greps keep their `docFailures > 0` exit).
2. One meta-test per runner (four files, e.g. `reporting.test.ts` beside each runner — new files, do not add to `runner-reporting/` which U6 may touch): copy the runner's case dirs to `os.tmpdir()` scratch, corrupt TWO cases so both fail, run the runner as a child process (it must read fixture root from an env/param — check how each runner locates its cases; if hardcoded `FIXTURE_ROOT = import.meta.dir`, add a `process.env.X_FIXTURE_ROOT ||` seam exactly like the verify-* scripts), assert exit≠0 and both case names in output.
3. Runners must pass clean (exit 0) after your change: `bun .claude/skills/dev-build-astro/test/offer-<x>/run-fixtures.ts` and `bun run test:sb-offer-<x>`.
4. Audit rows appended to `verdicts-u5.md` in the leaf folder: for each runner's scenarios, keep/split verdict with the named guarantee; the wireOfferForms row names the doc contract files it mirrors (`subroutines/phases/page-assembly.md`, `subroutines/finalize/forms-declaration.md` — verified against its DOC_CONTRACTS block) as the "test-local copy" justification, or is marked open.
5. `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity && bun run contracts:verify` pass.
6. Commit; return commit ID. Commits changing an existing test-path file need `Test-Change: <exact path> <source and reason>` trailer per changed file (path rule: files under test/ or matching test patterns).

## 3. Read-first

- `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` (all four — same shape).
- `.claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs` — meta-test reference (but keep each meta-test beside its runner).
- `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js` — env-root seam pattern (`process.env.X_FIXTURE_ROOT ||`).
- `implementation/verdicts-u2.md` lines on offer rows + review-B.md F2/F4 (in leaf folder).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Owned paths

- `.claude/skills/dev-build-astro/test/offer-forms/**`, `offer-privacy/**`, `offer-reservation/**`, `offer-scoping/**` only.
- New meta-test files inside those dirs.
- Do NOT edit package.json (A registers the new meta-test files if needed — note the desired script names in your report), do NOT edit `runner-reporting/`, `verify-*` scripts, or anything else.

## 5. Do-not

- No package.json / issues/ edits. No production-script edits outside the env-root seam inside the four runners. No weakening DOC_CONTRACTS or assertions. No broad try/catch. Mismatch → back to A.

## 6. Ordered steps

1. `bun install`.
2. Read all four runners; convert assert-exit → collect-failures per case; add env fixture-root seam if none.
3. Write four meta-tests; prove two-corrupt → both named + exit≠0; clean → exit 0.
4. Run all four runners clean + the four `test:sb-offer-*` scripts.
5. `hooks:parity && contracts:verify`.
6. Write `verdicts-u5.md` audit rows; commit with Test-Change trailers; return.

Advisory: ~6 files edited + 4 new, under ~50 turns.

## 7. Commands

Changed-tests: `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity && bun run contracts:verify`
Targeted: `bun .claude/skills/dev-build-astro/test/offer-{forms,privacy,reservation,scoping}/run-fixtures.ts`, `bun test ./.claude/skills/dev-build-astro/test/offer-*/reporting.test.ts`, `bun run test:sb-offer-{forms,privacy,reservation,scoping}`.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
