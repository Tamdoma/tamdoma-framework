# Implementation report: apply-proves-its-run

Slot A implement, 2026-11-23. Delegated run: 3 workers, wave 1 (all independent). Base `4c939bad32` (refreshed from `4736ba2d38` during implement-end rebase onto `origin/main`), committed head `78722af0d6`.

## Changed files and reasons

- `.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts` — D1: `rmSync(outputs.json, { force: true })` as first statement of `runApply` and in `import.meta.main` before `createGoogleClient()`; D2: exported `runSummary` (`readback-only` → run kind + live version + no writes; `built`/`published-existing` → `published version ...`), `appendApiLog` exported with the `- Published version:` line replaced by `- ${runSummary(outputs)}`, console line `analytics-apply: ${runSummary(outputs)}` (commit `36e266332c`, worker U1).
- `.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts` — criterion tests committed first at planning (`525f535feb` before rebase); A's wrong-expectation correction `96b2a6c864` dropped the gate assertion on the declined-branch halt (a declined dir legitimately passes the gate's declined leg — worker U1 mismatch, O2; gate's own `declined-gtm-import-pass` self-test pins exit 0).
- `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-run.md` — Step 3a desired-state guard block, `DESIRED_STATE_UNREADABLE`/`DESIRED_STATE_MISMATCH` error rows, two validation rows removed (commit `ba79542a6d`, worker U2).
- `.claude/workflow/scripts/run-execute-branch-live.ts`, `.claude/workflow/scripts/fixtures/execute-branch/` (`.gitkeep`, apply+declined `receipt.json`/`session.jsonl`) — deleted; paid runner proved only the removed prose rule (commit `ba79542a6d`, worker U2).
- `.claude/hooks/tests/analytics-config-contracts.test.ts` — "GA4 Configuration tag" → "GA4 destination tag" in one assertion message (commit `78722af0d6`, worker U3).
- `.claude/skills/arch-create-analytics-config/verification-gates.json` — `analytics-apply-output.description` rewritten to the script's actual contract (worker U3).
- `.claude/skills/arch-create-analytics-config/libraries/spa-tracking.md` — item 3 keeps `dest_ga` on `Pageview - All Pages`; pitfall 1 drops the "disable All Pages trigger" advice (worker U3).
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — line-204 comment no longer tells the reader to set a trigger on the config tag (worker U3).

## Worker returns

- U1 (`a5c742ebdd` → cherry-picked `36e266332c`): 38/39 tests; mismatch on `a rerun halted on a declined branch leaves no outputs.json` gate assertion — gate's declined leg passes a verifying import; resolved by A's O2 correction `96b2a6c864`.
- U2 (`d9691d1f96` → `ba79542a6d`): deletions + grep proofs clean; A amended the commit to add a `Test-Change:` trailer for `.gitkeep` (fixtures-matched path the worker's trailers missed).
- U3 (`22e5e0b20e` → `78722af0d6`): all checks green, one commit with trailer.

## Commands run and results

- Criterion 1+2 proof: `bun test --isolate ./.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts` on head `78722af0d6` → 39 pass 0 fail. `check criterion12-apply-tests: 0` (`implementation/check-criterion12-apply-tests-1795422944105-990938.log`).
- Criterion 3 absence: `! grep -rn "DESIRED_STATE_MISMATCH\|DESIRED_STATE_UNREADABLE\|run-execute-branch-live" .claude/ | grep -v '\.jsonl'` && `test ! -d fixtures/execute-branch` → exit 0, no output. `check criterion3-absence: 0` (`implementation/check-criterion3-absence-1795422946971-1012878.log`).
- Criterion 3 named commands: `bun run contracts:verify` exit 0 (warn lines only, pre-existing fixture warnings) `check criterion3-contracts-verify: 0`; `bun run test:wiring-checks` 351 pass `check criterion3-wiring-checks: 0`; `bun run test:analytics-config` 53 pass `check criterion3-analytics-config: 0`.
- Criterion 4: reviewer reads the U3 diff (`78722af0d6`) against `goal-to-gtm.md` Step 1b `dest_ga` shape — no keyword test per design.
- Checks: `akrogon verify` on `78722af0d6` → `verify leaf ...: green`, `verify cheap: 0` (`implementation/check-cheap-1795422995938-1111897.log`), wall time ~3 min.
- Planning reds kept: `criterion-tests-red3` (7 intended fails on the unchanged tree), `gate-stale-outputs-before` (exit 0 — stale outputs.json passed the gate pre-leaf).
- No paid sessions, no grants, no `.env` values touched, no live runs.

## Test-Change trailers

- `525f535feb` (planning test commit): trailer for the new cases.
- `96b2a6c864`: trailer citing the gate's documented declined-branch pass + `declined-gtm-import-pass` self-test for the corrected expectation.
- `ba79542a6d`: five trailers covering `.gitkeep` + the four deleted fixture files.
- `78722af0d6`: trailer for the contracts-test message-only change.

## check.fix round 1 (2026-11-23)

B's check.repair repaired F2 (`962ec0bb52` reproduction + `dd4e367f0a` summary fix — readback-only summary no longer claims "no writes" after a GA4 key-event restore) and F3 (`d507407fe7` — the Astro SPA recipe now pushes `spa_page_view` on `astro:after-swap` instead of `page_view` on `astro:page-load`, ending the initial-load duplicate). F1 was handed to A.

- F1 repair (`8889fa287c`, comment corrected under D13): `BRANCH_NOT_APPLY` is thrown on a deliverable whose recorded decision is `declined` — the branch file is external state written by preflight (the test rewrites it before the rerun), not something the halt writes. The unchanged gate evaluates the dir under its declined contract and exits 0 on the current state; the criterion's locked result (no stale outputs.json, no stale certification) is met, and the test asserts that gate outcome. Operator decision D13/O1 (brief.md criterion 1 correction, 2026-11-23) adopted the same reading: for `BRANCH_NOT_APPLY` only the removal is required; verifier passing is correct. Command: `bun test --isolate ./.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts` → 40 pass (`check f1-reconciled-tests: 0`, `implementation/check-f1-reconciled-tests-1795423513151-2533117.log`). `akrogon verify` on `8889fa287c` → green (`check-cheap-1795423546808-2549362.log`); the comment-only change does not alter behavior.
- Before/after: before `78722af0d6` (B's reviewed head), after `cbc9903e5b` (`8889fa287c` assertion + `cbc9903e5b` comment fix). `akrogon verify` on `cbc9903e5b` → green.

## Known limitations and unverified criteria

- The CLI console line is not observed in a real subprocess (needs OAuth); `appendApiLog` and `runSummary` are observed, and both sinks call the same function (D2).
- Whether SPA `page_view` pushes reach GA4 without a shipped `customEvent` trigger is unmeasured (documented in the corrected texts; not this leaf's scope).
- Criterion 4 is a reviewer reading; no mechanical proof exists by design.
- `verify-analytics-apply.js` unchanged per plan — the gate now fails closed because halts leave no `outputs.json`.
