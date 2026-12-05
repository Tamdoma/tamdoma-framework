# Review A: provider-path-resolve

check.review, slot A, 2026-12-03. Base `8db219ee4b`, reviewed head `6b376f8647`. Diff: `c04295a93a` (planned tests), `1a96395073` (U1 scripts), `6b376f8647` (U2 docs). Reviewed blind, no contact with B.

## Verification evidence

- `akrogon verify` receipt on `6b376f8647`: `verify leaf 6b376f8647...: green` (implement pass; no branch change since — HEAD is unchanged, receipt stands).
- `check wave1-after-u2: 0` — 16/16 leaf criterion tests green on the reviewed head.
- `check ppr-existing-missing: 0` — the kept pre-existing case green on the reviewed head.
- Red-first evidence: `check-ppr-criteria-red` (12 planned fails pre-implementation), `check-ppr-c2-violation` (deliberate output-dir-refusal injection red, reverted) — recorded in plan.md, verified in the logs.
- Proof recency: proofs ran on the same head under review; no test, helper or fixture changed after them.

## What I checked

- `path-args.ts` against plan D1: normalize, absolute classification (`/`, `//` via `startsWith('/')`, `^[A-Za-z]:/` after `normalizePath`'s backslash conversion), leading `./` stripping, `..` first-segment refusal naming flag and original value, otherwise `resolveRepoPathField`. Conforms. The classifier matches `resolveRepoPathWithOps`'s own absolute test, so nothing the library treats as absolute is refused and nothing it would re-root escapes classification.
- The four scripts' `parseArgs`: resolution is the last step after all validation in each, so usage errors keep exit 2 and the `--pages ../x` enum case stays exit 2 (test-pinned). `build-providers.ts` resolves before the `defaultRankingPath` join, so the probe uses the resolved `--output-dir` (design requirement). `--recording` untouched; `--pages`/`--now`/`--url`/`--publisher`/`--min-providers` untouched.
- Parse-catch HALT branches in all four `main`s: `HALT: `-prefixed error → message to stderr, exit 1, no usage line; everything else keeps usage + exit 2. Matches design correction (never exit 2 for the refusal).
- `runCheck` reorder: config read + validate + exclusion list above the observations verdict. Criterion 1 holds for unreadable and unparseable config in both observations-present/absent combinations. The exit-3 contract otherwise unchanged; existing test at build-providers.test.ts stays green.
- Criterion-3 tests pin exact deep verdicts from both cwds (`OK 16 files pass`, `OK 75 pages`, `OK 42 pages`, `STALE providers.json`); the `.spec` spec-base-outside-repo arrangement exercises the input-vs-resolution split the correction demands. Child processes, real fixture, no mocking of the unit under test.
- Live consumers: `run-satellite-live-replay.ts:1431-1447,:2428` passes absolute paths throughout (`path.join(ROOT/consumerRoot, …)`) — unaffected, as the design states. `site-draws.ts:891` emits a guidance string, no invocation. No other in-repo invocations of the four scripts exist.
- Docs: the nine rewritten pages are pure substitutions; flags, placeholders, continuation layout and routing prose unchanged. Both scans green. `subroutines/discovery/search-providers.md` verified command-free. `runbook.md` uses subroutine names and repo-root commands already — unaffected. No `AREA.md` in the diff.
- Report vs plan: report links every criterion to its green evidence; wave order and worker protocol followed; no skipped or filtered planned tests; the `-t` invocation of the existing case is the plan's own proof command.
- Test-Change trailers: `c04295a93a` carries one per new test file, single lines; implementation commits touch no test files, correctly carry none.
- Model-choice surface: none in this leaf. No paid, live or network operations.
- Doc-page check for changed behavior: the pages describing the changed behavior are the nine rewritten pages themselves plus the halt descriptions, below.

## Findings

### Fixes

None.

### Nits

- **N1 — `INPUT_PATH_REFUSED` appears in no halt listing.** `subroutines/finalize/build-providers-file.md` step 4 enumerates exit-1 codes as "`CODE` one of …" without it, and the other three finalize pages similarly omit it. Deferred because: the enumeration is already non-exhaustive in practice (upstream halts such as `SITEMAP_MISSING` surface through the same scripts unlisted), SKILL.md/quickref routing surfaces any `HALT:` line verbatim regardless of code, the refusal's own message is self-explanatory and self-healing (the operator corrects the path), and a documented refusal cannot be triggered by correct usage — repo-relative and absolute inputs never carry a leading `..`. Promotion evidence: an agent or operator confused by the halt in practice, or a routing step that pattern-matches the listed codes.
- **N2 — the exclusion-list read moved ahead of the observations verdict.** In `--check`, a malformed `excluded-providers.json` now halts (exit 1) where observations-absent previously printed `MISSING` (exit 3) first. Deferred because: the malformed operator file is a durable-state error that would halt the very next step anyway (signpost 4a's judge-from-current-state direction), the config canonical layout makes the combination rare, and no criterion names the ordering of these two failures. Promotion evidence: a real network blocked from its research routing by an exclusion-list error it did not need to read yet.
- **N3 — the resolve-loop and parse-catch branch are duplicated across four scripts.** Same five-line loop, same four-line catch branch, four times. Deferred because: the single implementation lives in `path-args.ts` as signpost 3a requires, the loops differ per script (flag sets, CliArgs shapes), and a shared parse wrapper would be a larger abstraction than the duplication it removes. Promotion evidence: a fifth script joining the pattern or a divergence bug across the copies.

## Verdict

`nits` — no Fix; three Nits recorded above.
