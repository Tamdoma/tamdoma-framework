# check.review — slot A

- **Base:** e4a0ce85414b1ff966860d174b7196e634d655ab
- **Reviewed head:** 302b4b119
- **Scope:** whole diff `e4a0ce854..302b4b119` (13 files, +716/-163), judged against plan.md D1–D7, brief.md done-criteria, design.md exclusions, implementation/report.md.

## Verification evidence

- `test_changed`: green via recorded `akrogon run-check` — all four lanes 0 fail (report.md).
- `cheap`: exit 0 direct run (report.md); lint clean on reviewed head.
- `selftest`: 3744/0 on clean retry; contamination-class reds filed `inconsistent` with `implementation/compare-selftest-1.json`.
- Lane-level green runs observed in implement pass: page-measure case-browser suite, deploy-core shared-browser block, variant-review/parity proof tests, site-nav `browser.*` check ids.
- Docs check: `test-audit-satellite-network/rendered-review-prep.md:45` still claims "one headless browser launch per run" — accurate (production `prepare-review-captures.mjs` still launches once). `test-audit-design-impeccable/rendered-variant-review.md` BROWSER_UNAVAILABLE halt contract unchanged (stderr + non-zero preserved). No AREA.md in diff. No documented behavior changed elsewhere.

## Findings

### Fix F1 — `missing-browser` env mutation can poison the concurrent `pass` child's environment

- **Location:** `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`, `runSelfTestCase` missing-browser branch (~line 615).
- **Source:** the self-test's own worker pool — `SELF_TEST_CONCURRENCY = 4` workers run `missing-browser`, the spawned `pass` case, and in-process cases concurrently.
- **Defect:** `missing-browser` assigns `process.env.CDP_BROWSER_BINARY = '/nonexistent/browser/binary'` in the lane process. The `pass` case's `runCaseChild([...], { env: c.env ?? process.env }, ...)` captures the live `process.env` object, and `spawn` reads it at spawn time. If the spawn lands inside the mutation window (which spans an `await launchIsolatedBrowser()` and its throw), the `pass` child inherits the bogus binary and exits with `BROWSER_UNAVAILABLE` — a spurious failure of the one retained CLI case, and a flaky-lane cause indistinguishable from a real defect.
- **Consequence today:** intermittent red `pass` case in `test:variant-review` and `test_changed`, misattributing launch failure to the product path.
- **Criterion/check hit:** done-criterion 2 (the spawned-CLI case must run unperturbed); lane reliability under `test_changed`.
- **Suggested repair:** run `missing-browser` serially outside the worker pool (before or after `Promise.all`), so the env window can never overlap another case's spawn or launch.

### Fix F2 — in-process self-test cases lost their per-case deadline

- **Location:** same file, `runSelfTestCase` in-process branch (~line 628) and `SELF_TEST_CASES` `timeoutMs` fields.
- **Source:** any fixture case that hangs a page-measure op (e.g., a serve/navigate that never reaches the awaited state — the class of regression the self-test exists to catch).
- **Defect:** previously every case ran under `runCaseChild(..., c.timeoutMs ?? SELF_TEST_TIMEOUT_MS)` with a detached process-group kill. The in-process path has no deadline: `r.timedOut` can never be set, and `c.timeoutMs` is now dead config for every case except the spawned `pass` case. A hanging case stalls the lane until the outer harness timeout kills the file — no `timed out after Ns` per-case report, no `self-test.log` section for the hung case.
- **Consequence today:** worst-case lane stall plus lost diagnosis, replacing a working per-case timeout.
- **Criterion/check hit:** done-criterion 2 in-process conversion must preserve the self-test's failure reporting; maintainability defect (`timeoutMs` silently ignored).
- **Suggested repair:** wrap the in-process `run(...)` call in a deadline (`Promise.race` against a timer that sets `timedOut`/`status`), so `c.timeoutMs` keeps meaning for both paths.

### Nit N1 — `/not found/i` tolerance regexes likely never match real CDP errors

- **Location:** `page-measure.mjs` `closeCaseBrowser` and `closePage` — `if (!(e instanceof Error && /not found/i.test(e.message))) throw e`.
- **Concern:** actual CDP messages are "No target with given id found" (`Target.closeTarget`) and "Failed to find browser context with id" (`Target.disposeBrowserContext`) — neither contains the literal "not found", so both tolerances re-throw on the very states they claim to tolerate. Unreachable today: no caller double-closes a case context or a tab. Exact message text unverified on this host's Chromium.
- **Deferred because:** no reachable path triggers it; would only matter if a future caller double-disposes.
- **Promotion evidence:** a probe calling `disposeBrowserContext`/`closeTarget` twice against the pinned browser and capturing the real error text.

## Verdict

**fix** — F1 and F2 are concrete defects in the leaf's own diff. F1 is a reachable cross-case race in the self-test's concurrency model; F2 silently dropped a working timeout contract. Both repairs are small and localized to `review-variants.mjs`.

## check.fix re-check — 2026-10-14

- **Range:** `git range-diff e4a0ce854..302b4b119 63fab20bf..967650c74` — 10 commits identical, one added repair commit `967650c74` (rebase onto 63fab20bf introduced no content changes).
- **A F1** — confirmed repaired: `missing-browser` runs serially at `results[0]` before `launchIsolatedBrowser()` and the pool; env window can no longer overlap the `pass` spawn.
- **A F2** — confirmed repaired: in-process `run()` races a `timeoutMs` deadline producing `{timedOut:true}` for the existing report branch; timer cleared in `finally`.
- **B F1** — confirmed repaired: `selfTest` exported; new child case monkeypatches `chromium.launch` and asserts exactly 1 launch across the fixture loop; report records deliberate break (`{ browser }` removed → `launches=20`, exit 12, red) and green re-run (2 pass / 0 fail, 76.6s) on 967650c74.
- **B F2** — confirmed satisfied: timings.jsonl shows `cheap` exit 0, `selftest` exit 0 (3744/0), `test_changed` exit 0 (1372.6s), all through `akrogon run-check` on the repaired head with logs kept under `implementation/`.
- No defect introduced by the repair; A N1 stays a deferred Nit (no repair owed).
- **Verdict: ready**
