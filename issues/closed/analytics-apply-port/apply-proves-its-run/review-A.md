# Review A: apply-proves-its-run

check.review, slot A, 2026-11-23. Base `4c939bad32`, reviewed head `78722af0d6`. Blind review: B's review not read.

## Diff read

`git diff 4c939bad32..HEAD` — 13 files, +119/−1030:

1. `SK/scripts/apply-gtm-api.ts` — `rmSync(<dir>/outputs.json, {force:true})` is the first statement of `runApply` (line 373) and runs in `import.meta.main` after `dir` resolves, before `createGoogleClient()` (line 481). `runSummary` exported with the two shapes plan D2 names; `appendApiLog` exported, `- ${runSummary(outputs)}` replaces `- Published version:`; console line `analytics-apply: ${runSummary(outputs)}`. Matches D1/D2 exactly. `readback-only` summary: `readback-only: live version X on Y matched the import file; no writes` — names the kind, no publish wording. Traced every halt path: all throws inside `runApply` follow the first statement; `MISSING_ENV`/`OAUTH_REFRESH_FAILED`/usage-error exits follow the CLI removal. Covered.
2. `SK/test/apply-gtm-api.test.ts` — five halt cases (bad branch JSON, `BRANCH_NOT_APPLY`, `STREAM_NOT_FOUND`, `VERSION_COMPILE_FAILED`, CLI `MISSING_ENV` subprocess) each seeding a real `outputs.json` then asserting absence + gate exit 1; two `runSummary` cases; one `appendApiLog` case. `deliverable()` gained `analytics-config.yaml` (`container.type: gtm`), required by `verify-gtm-import.js` inside the gate's apply-elected leg. Boundary: in-memory fake client + real subprocess + real gate binary — smallest real boundary per criterion.
3. `execute-run.md` — Step 3a block, both error rows, both validation rows removed; Steps 3b/3c keep labels as planned. Deleted rule's redundancy verified live: `declined-import.md` Step 4 rebuilds `gtm-desired-state.json` with `measurement_id` from the branch (lines ~101-135), and `google-targets.ts` `resolveTargets` halts `STREAM_NOT_FOUND` (line 64).
4. `.claude/workflow/scripts/run-execute-branch-live.ts` + `fixtures/execute-branch/` — deleted; no references outside the deleted tree (grep clean before and after; `contracts:verify`, `hooks:typecheck`, `test:wiring-checks` green).
5. `analytics-config-contracts.test.ts` — assertion message only: "GA4 Configuration tag" → "GA4 destination tag". Assertion unchanged.
6. `verification-gates.json` — description rewritten; checked line-by-line against `verify-analytics-apply.js`: declined→`verifyDeclinedBranch` (config required, ga4-direct passes, else `verifyImportFile`), offer-import early-pass, apply-elected→outputs existence/targets/`matched`/`live_version===published_version`/`verifyImportFile`. Accurate; "a halted run cannot pass on a previous run's file" now describes the leaf's mechanism.
7. `spa-tracking.md` — item 3 keeps `dest_ga` on `Pageview - All Pages`, pitfall 1 drops "disable the All Pages trigger". Consistent with `goal-to-gtm.md` Step 1b.
8. `gtm.md` — line-204 comment corrected; no trigger instruction on the destination tag remains in the owned scope.

## Evidence

- `akrogon verify` receipt green on `78722af0d6` (`implementation/check-cheap-1795422995938-1111897.log`), run by A at implement end on this head.
- Criterion tests: 39 pass (`check-criterion12-apply-tests-1795422944105-990938.log`), rerun on this head after rebase.
- Absence grep + dir check: `check-criterion3-absence` exit 0.
- `contracts:verify` (0, warns only on pre-existing fixture), `test:wiring-checks` 351 pass, `test:analytics-config` 53 pass — all on this head.
- Planning reds kept in `implementation/` show fail-before on the unchanged tree.
- No paid runs; `budget.jsonl` join vacuous. No `grants[]`, no `.env` reads.
- No AREA.md in the diff. Docs: `SKILL.md`/`contracts.md`/`analytics-tracking.md` claims about `outputs.json`, `declined-import` and the gate stay true; no documented behavior changed beyond the leaf's owned edits.

## Findings

- Nit N1: `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` line ~431 prose "GTM Setup: Create a Custom Event trigger for `page_view` and use it to fire your GA4 Page View tag" still carries the generic manual-setup advice predating the leaf; it does not touch the destination tag (criterion 4's named scope is satisfied) and the shipped container builds no `page_view` consumer, so it is stale-but-harmless today. Deferred: outside the leaf's owned change list; would become a Fix if shown to mislead a real walk into editing `GA4 - Config`.
- Nit N2: `appendApiLog` drops `previous_version` from the log line (it lives in `outputs.json`). Consequence: none observable; recorded only.

## Test-Change trailers

Not the reviewing seat's formal list (B's), but verified: `525f535feb` (new cases), `96b2a6c864` (expectation correction citing the gate's declined-leg contract), `ba79542a6d` (five fixture paths incl. `.gitkeep` added by A's amend), `78722af0d6` (contracts-test message-only).

## Verdict

nits — all four done-criteria proven on the reviewed head; two deferred Nits recorded.

`akrogon phase apply-proves-its-run merge --slot A --verdict nits`
