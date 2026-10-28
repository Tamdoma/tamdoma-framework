# Implementation report — package-layout-repair

Base: `4d6c1ff7f` (AKROGON_BASE; branch already rebased at refresh — `git rebase origin/main` reported up to date).
Head: `cd5298836441f19ff07c6ff72c2978af458fb6bc`.

Delegated run: W1 = {U1 records+schema, U2 docs} in parallel (disjoint paths), W2 = {U1 verify script} after W1 landed. Workers ran in detached worktrees `package-layout-repair-u{1,2,3}`; all removed after cherry-pick.

## Changed files and reasons

- `549e813d0` `.claude/skills/_shared/libraries/site-review.schema.json` + `satellite-review-records.ts` — design finding is `{url_path, failure}`; `heading` dropped from schema `anyOf` member, `ReviewFinding` union and `parseFinding`. Legacy files keep parsing (named-key reads, no `additionalProperties`). D1. (Worker sa-1, commit 980d371b)
- `30bcce34b` `rendered-satellite-review.md`, `rendered-review-verify.md`, `test-audit-satellite-network/SKILL.md` — ownership rule (package file or selector → design; else content/photo/chrome lanes), `url_path`/`failure` fields; pass-or-skipped rerun; merge at any count with variety file consumed only at ≥2; per-row `spec_path`; `INSUFFICIENT_SITES` out of the halt list. D6/D7. (Worker sa-2, commit 137d359e)
- `cd529883` `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `rerunComparison` accepts `pass`/`skipped`; `mergeVarietyFindings(VarietyFindings | null, …)` stamps `spec_path` at row creation (variety-findings.json pair-created, `<site>/08-review/site-review.json` finding-created); `designFindings` reason `${url_path}: ${failure}`; merge + request/blocked writes unconditional, variety-file legs + `p2_coverage` stay inside `siteIds.length >= 2`; `spec_path` stripped from blocked rows on disk; `mergeReviewFindings` order unchanged. D2–D5. (Worker sa-3, commit 335c6524)
- Test commit `05186bab3` (planning): `all-kind-review.test.ts`, `verify-rendered-review.test.ts`, `run-fixtures.ts` — `Test-Change:` trailers on the commit.

No commits changed a `src/test-files.ts`-matched path after the test commit, so no further `Test-Change:` trailers were required.

## Commands run and results

| label | command | head | result | log |
|---|---|---|---|---|
| c1-parse | `bun test …/all-kind-review.test.ts` | cd529883 | 15 pass / 0 fail | implementation/check-c1-parse-1793133231054-1274192.log |
| c5-rubric | `bun test …/verify-rendered-review.test.ts` | cd529883 | 25 pass / 0 fail | implementation/check-c5-rubric-1793133231290-1274282.log |
| c1-e2e | `run-fixtures.ts --only 'design finding'` | cd529883 | green | implementation/check-c1-e2e-1793133233574-1275064.log |
| c2-e2e | `run-fixtures.ts --only 'one-site'` | cd529883 | green | implementation/check-c2-e2e-1793133234019-1275421.log |
| c3-e2e | `run-fixtures.ts --only 'same_design pair'` | cd529883 | green | implementation/check-c3-e2e-1793133237294-1275648.log |
| c3-e2e-blocked | `run-fixtures.ts --only 'blocks a spent site'` | cd529883 | green | implementation/check-c3-e2e-blocked-1793133237775-1275779.log |
| c4-e2e | `run-fixtures.ts --only 'photo finding halts'` | cd529883 | green | implementation/check-c4-e2e-1793133238162-1275931.log |
| changed-tests | `bun test` verify-rendered-review + all-kind-review | 30bcce34b+ | 40 pass | implementation/check-changed-tests-1793133136781-1258681.log |
| changed-tests-prep | `bun test …/design-prep.test.ts` | 30bcce34b+ | 12 pass | implementation/check-changed-tests-prep-1793133144890-1259377.log |
| cheap | printed `checks.cheap` command | 30bcce34b+ | exit 0 | implementation/check-cheap-1793133170855-1261418.log |
| verify | `akrogon verify` | cd529883 | `verify leaf cd529883…: green` | receipt kept by the command |

Wall time (minutes-sized): `cheap` ≈ 2 min (full suite); `akrogon verify` ≈ 3 min on a fresh checkout; each `run-fixtures.ts` case ≈ 3–8 s; unit tests < 1 s.

## Criterion → proof mapping

1. Design request carries `<url_path>: <failure>` reason + operator entry: T-parse (c1-parse), T-e2e-1 + T-e2e-3 (c1-e2e, c3-e2e) — green; design-prep half already proven by `design-prep.test.ts` (changed-tests-prep).
2. One-site network writes the request through a `skipped` comparison: T-e2e-2 (c2-e2e) — green.
3. Finding + same_design pair fold to one request; spent allowance blocks: T-merge-null (c5-rubric file), T-e2e-3/4 (c3-e2e, c3-e2e-blocked) — green.
4. page_content/photo halt first, no request or envelope: T-e2e-5 (c4-e2e) — green; regression guard was proven red via deliberate break at planning (`check c4-e2e: 1`).
5. Rubric states ownership rule and fields: T-rubric (c5-rubric) — green.

## Worker returns (folded)

- sa-1 (brief-1, records+schema): commit 980d371b, `check brief1-records: 0` — all T-parse green. Unverified-by-test criterion 4 (`writeSiteReview` emits no heading) is covered by the type change itself.
- sa-2 (brief-2, docs): commit 137d359e, `check brief2-docs: 0` — rubric tokens green. All 5 criteria verified.
- sa-3 (brief-3, verify): commit 335c6524, all six section-7 checks exit 0 — 40 unit tests, all five e2e cases. No limitations.

## Known limitations

- `findings!` non-null assertion in the second `>= 2` block (p2_coverage): safe because the first block always assigns it; kept to match the doc's "merge, then synthesize" order without re-nesting.
- `_shared/libraries/satellite-review-records.test.ts` remains stale (pre-existing, unwired — plan's recorded gap, out of scope).

## Unverified criteria

None.

## check.fix 2026-10-27 — proof-command correction (F1 from review-B)

- Old command: `akrogon run-check --name c4-e2e -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'PHOTO_REPAIR_REQUIRED'`.
- New command: `akrogon run-check --name c4-e2e -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo finding halts'`.
- Reason: `--only` is a case-name substring filter (`run-fixtures.ts:143-147`); no case name contains `PHOTO_REPAIR_REQUIRED`, so the planned invocation exits 1 with `--only "PHOTO_REPAIR_REQUIRED" matched no fixture cases` (`check b-c4-planned: 1`, `implementation/check-b-c4-planned-1793133367938-1295381.log`).
- Equivalence guard: the replacement runs the same single case `a photo finding halts before any design request is written` — green on the current head (`check c4-e2e: 0`, `implementation/check-c4-e2e-1793133238162-1275931.log`) and red under planning's deliberate break (`check c4-e2e: 1`, `implementation/check-c4-e2e-1793132509923-1002023.log`, `request written before the photo halt: site-1`). `plan.md:84` corrected to the new command in the leaf folder (no code commit; artifact-only).
- No test, proof input or product file changed in this pass; the committed head `cd5298836441f19ff07c6ff72c2978af458fb6bc` keeps its green proofs and the `akrogon verify` receipt at `/home/ivan/.akrogon/verify-passes/0a4b3354-c442-4387-a991-ec32c6d0ce08/record.yaml`.
