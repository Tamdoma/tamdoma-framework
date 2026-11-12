# Merged map: unnamed-verify-reds

Merged by A, 2026-11-11, from slots/map-A.md and slots/map-B.md. A tag cites a line that slot wrote. B's evidence appendix (map-B.md, `## Evidence appendix`) holds every red-to-green pairing with its log lines. A rechecked the B claims its picks depend on and marks them "(B, A rechecked)". Main moved from `df3d5a85a9` to `5450d748cf` during the map.

## Where names come from

- The log always names the failing script, as `<script> | Exited with code <n>` from Bun's fan-out. The runner inherits output and knows only "cheap" and "core". (A,B)
- This repo prints five kinds of failure: `bun test` lines `(fail) name`, custom scripts `[FAIL] assertion`, Playwright titles, lint and typecheck diagnostics, and guard, spawn or signal lines. (B) 168 leaf scripts, 112 of them custom. (A)
- akrogon `flaky.ts` `failedTests` reads only the `bun test` line. No match is `(no test name)`. `(unnamed)` is Bun's own word for a hook timeout. `(log gone)` is a log that `readLog` cannot find. (A,B)
- akrogon joins stdout and stderr one after the other in the kept log, so line order across the two is not time order. (B)
- The "last seen" time in the flaky list is the green run's end. A resolved test never leaves the list. The list is a history of flips, not a list of open defects. (B)

## Other readers of the names

- akrogon `verify.ts` `knownRedReceipt` lets a red head pass when every failed name also failed on its merge base. Two different unnamed failures both read `(no test name)` and cover each other. That is a wrong pass in the merge gate. (A,B)
- akrogon `verify.ts` `newRedUnits` groups red-main notices by the same names. (A,B)
- The merge owner's reading duty in `.claude/guides/testing.md` cannot act on an entry without a name. (A,B)

## The unnamed entries

- 12 `(no test name)`: 8 `test:remote-image` (`[FAIL] no network attempts during build: GET /; GET /`), 3 `test:variant-parity`, 1 `test:e2e:emdash-kit`. (A,B) B splits the parity three into two signatures with one cause, the single state read. (B)
- The `CONNECT cdn.shopify.com:443` line is the planted control from `proxy-control.js` and appears in green logs too. (A,B)
- 2 `(unnamed)`: `test:emdash-kit` hook timeouts, 6.1 s and 7.7 s. (A,B) B places them at `local-dev.test.ts` `afterAll`, which has no deadline of its own, and notes `teardown-timeout.test.ts` checks two other files only. An inference from suite order. (B, A rechecked the two files)
- 35 `(log gone)`: all before 2026-10-27. (A) Commit `aac40283de` (2026-10-27) deleted the closed-leaf evidence packs in this repo. B recovered all 35 from Git history. They are a mix: six more remote-image `GET /` reds, heavy fixture setup and teardown, a shared-browser subprocess exit 11, and others. (B, A rechecked the commit: 5,130 files, "drop closed-leaf evidence files and packs")

## Open causes, by mechanism

| Cause | Tests | Flips | State |
|---|---|---|---|
| C1 stray `GET /` on the recording proxy port | `test:remote-image` | 8 since 10-27, 6 more in the recovered logs | Open. Sender unknown. (A,B) |
| C2 font capture quits and launches the shared browser | 5 font-gate tests, recapture refresh | 13 | Open. `capture-chain-evidence.ts` `assertSiteFonts` runs `blepsis quit`, `launch`, `open_tab`, `connectOverCDP`, `close`, `quit` with no owner. (B, A rechecked) |
| C3 capture moves on before requests are seen | 4 capture tests in `deploy-core.test.ts` | 13, 4 after the trace leaf | Open. `unchanged-output.ts` `captureRoute` advances after 100 ms of quiet. (B) Logs: empty unfinished list, missing digest. (A,B) |
| C4 emdash-kit teardown runs past the hook deadline | `test:emdash-kit` | 2 | Open. (A,B) |
| C5 storefront image state differs between captures | 2 tests in `storefront-evidence.test.ts` | 4 | Open. Cause not proven. (B) A saw them in the same red run as a font-gate connect failure. (A) |
| C6 assemble parity checks out the whole old repo | `body-binding.test.ts` criterion 4 | 1 | 61.3 s against a 60 s bound. B proposes retiring the historical comparison, an operator decision. (B) |
| C7 others, one or two flips each | F5 operator redesign, autoplay rejection, capture-failure-mode, root-state-guard SIGTERM | 5 | Cause not proven. (B) |
| Fixed | variant-parity (2026-11-09), e2e emdash-kit start (2026-10-27), join prep load wait | | No leaf. (A,B) |

## Why the list refills

- Every new test that starts a browser, a server or a port inside about 16 parallel lanes can add a flake. A fix leaf starts only when someone can name the test. The unnamed ones never got one. `test:remote-image` flaked more than any named test in two weeks. (A)
- The list also changes when evidence is deleted. (B)

## Points where slots differ

- D1 Statement. B: change it. "Names a script and test" cannot hold for lint, typecheck, guard or signal reds. Aim for attributable failures and removed race mechanisms. A: half of it stands, the naming half belongs to the reader. Same direction, B's wording is sharper.
- D2 A repo leaf for clearer failure lines. B: possible as one small leaf after akrogon settles what it reads (its A8). A: no leaf, nothing built here.
- D3 Remote-image. A: a proxied request carries a full URL or is `CONNECT`, so count only those. B: find the sender first. Ignoring `GET /` silently would make the test green without proving the build downloads nothing.
- D4 How many leaves. A: four causes (C1 to C4). B: adds C5, C6 and C7 as their own bounded work, says none of C7 has a ready contract.
- D5 `(log gone)`. A: nothing to fix. B: retention is a fork. Either keep packs that stay readable or keep the failure name in the receipt, which is akrogon's.

## Agreed pitfalls

- Prove the mechanism, not the absence: a local witness that forces the bad order, red before and green after. Quiet reruns prove nothing. (A,B)
- No retry, no quarantine, no blanket timeout raise (verify-revisit cut-rules Q5). (A,B)
- A parser of every `[FAIL]` line would name planted controls. (A,B)
- A fix must keep what the test measures. Remote-image must still fail on a real build request. Capture must keep both widths and chained requests. (A,B)
- Changing what a blocking check requires is the operator's decision. (B)
