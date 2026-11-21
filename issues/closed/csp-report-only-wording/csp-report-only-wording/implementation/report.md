# Implementation report: csp-report-only-wording

Mode: serial-solo (every wave holds one unit; config `implement: subagents`, no workers).
Base: `3c82a850ed8dd1f815fe4adeaa5166dc72356355`. Head: `40a90b2e6e22f51fb5da8820e1d6f70d0882502d`.
Refresh: branch already on current `origin/main` tip at pass start; no rebase move.

## Changed files

- `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` — new test `missing-CSP row keeps warning/review-needed and states the Report-Only boundary` (commit `0abc8a1a5c`, `Test-Change` trailer). Planned criterion-1 mechanical cover.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — Guidance cell of the missing-CSP row now states: the crawl sees only the enforcing `Content-Security-Policy` header; a `Content-Security-Policy-Report-Only` stage is not confirmed by a re-crawl and does not clear the finding; the plan names a direct response-header check for that stage; the finding clears when the enforcing header ships (commit `40a90b2e6e`). Severity `warning` and fixability `review-needed` unchanged.

No other file changed; diff vs base is exactly these two paths.

## Commands run

- `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`
  - red at planning on `0abc8a1a5c` minus the doc edit (`check csp-row-red: 1`): guidance lacked all four claims. Wall: ~4s.
  - red by deliberate break, severity `warning`→`error` (`check csp-row-red-class: 1`), edit discarded. Wall: ~4s.
  - green on `40a90b2e6e` (`check csp-row-green: 0`): 10 pass, 0 fail. Wall: ~4s.
- `akrogon verify` on committed head `40a90b2e6e`: **green** (`verify leaf 40a90b2e6e22f51fb5da8820e1d6f70d0882502d: green`). Wall: minutes.
- `bun install --frozen-lockfile --backend=copyfile` in the worktree before the first run (missing deps; `js-yaml` resolution error otherwise).

## Criterion proofs

1. **Row states the three points and keeps `warning`/`review-needed`.**
   - Mechanical: `check csp-row-f1: 0` on `b74e15dba` (test asserts the row exists and holds `warning`/`review-needed`; guidance-wording assertions removed under review-B F1 — keyword presence is a proxy for the semantic read).
   - Semantic: reviewing seat reads the row against `issues/chart/seo-audit-lane/forks/csp-report-only.md` `## Taken`. This carries the three-points condition.

## check.fix repair (2026-11-21)

- **review-B F1** — removed the four guidance-prose assertions (`Content-Security-Policy`, `Report-Only`, `re-crawl`, `response-header`) from the criterion-1 test, keeping row existence and class checks. Before `40a90b2e6e`, after `b74e15dba`, `Test-Change` trailer. Rerun `check csp-row-f1: 0` (10 pass, wall ~8.5s). `plan.md` D3, criterion-1 proof mapping and Implementation notes updated to match.
- **review-B F2** — repaired by B in this pass's artifacts (see review-B.md check.repair entry); no A action.
2. **Model's wording on a run — model-choice.** The reading is recorded under `## Implementation notes` in plan.md. The edited row changes an instruction that the technical SEO audit's triage model reads. Existing recordings remain evidence of their original inputs. The held `triage-rule-edges-rerecord` leaf will capture the model's wording under the revised instructions in the `triage-inventory-rows` case.

## Known limitations / unverified

- The crawl still cannot see a Report-Only stage; #791's uncovered part stays Off route.
- The triage model's wording on a future run is unproven here by design (criterion 2).

## Docs

Affected doc is the owned subroutine doc itself; no AREA.md, index or kit doc is stale from this diff.
