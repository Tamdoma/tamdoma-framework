# Implementation report: reject-literal-removal (slot A, implement)

Base: `165294685ee10ca8284633b580a7e42dcb871a5d` (rebased from `91515098cc` onto `origin/main` during the opening refresh). Committed head: `4f6962141`.

## Refresh record

- `git fetch origin main` → `origin/main` `165294685e`; `git rebase origin/main` clean, test commit replayed as `e9849a6977`. Prior base `91515098cc`, new base `165294685e`. `AKROGON_BASE` confirmed `165294685ee10ca8284633b580a7e42dcb871a5d`.

## Changed files and why

- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` — deleted `hasDataConsentReject`, the `simple_banner && !hasDataConsentReject` print block, and the four requires only it used (`node-html-parser`, `@babel/parser`, `@babel/traverse`, `./lib/mockup-prefix/script-references`). -30 lines. `listHtmlFiles`, `CONSENT_REJECT_EXPRESSION`, `SCRIPT_EXECUTION_CONSENT_REJECT_MISSING` and every browser consent case kept.
- `learnings/LESSONS.md` — removed the 2026-11-18 reject-marker-scanner line.
- `learnings/history/2026-11-18-nonblocking-wiring-advisory-vs-runtime.md` — appended `Applied 2026-11-21 by a8fd4d50fe: …` in its own commit per D4's corrected two-commit sequence (a commit cannot cite itself; precedent `ac00e94130`/`79465165dc`).

## Commits (oldest first)

1. `e9849a6977` — tests-first: two stderr-silence cases in `consent-ad-signals.test.ts`, `Test-Change` trailer.
2. `a8fd4d50fe` — product diff: script deletion + LESSONS.md line removal.
3. `4f6962141` — `Applied` append to the history file citing commit 2.

## Commands run and results

Environment note: this shell's `$TMPDIR` pointed at a reaped run-check scratch dir (`/var/tmp/akr-1000/6855/5be0f518`), which crashed `run-check` inside `mkdtemp` until prefixed `TMPDIR=/var/tmp`; recorded here, no leaf code cause.

- `check c4-grep-no-babel-pin: 0` — no `hasDataConsentReject|babelParser|@babel|node-html-parser|script-references|isExecutableInlineScript` in the script (criterion 4).
- `check c5-lessons-retired: 0` — LESSONS.md clean of the lesson, history tail is the `Applied` line, leaf diff carries script + test + both learnings files (criterion 5).
- `check c2-script-execution-gate-selftest: 0` — `bun run test:script-execution-gate` green: script loads and all fixtures pass with the four requires gone (criteria 2 and 4).
- `check c123-consent-ad-signals: 0` — `bun run test:consent-ad-signals`, 18/18 pass in 42.94s: both new stderr tests green, every `*-fail` fixture still fails under its named token, deliberate-break tests red-path intact (criteria 1, 2, 3).
- `check c2-emdash-simple-banner: 0` — `bun test --isolate ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts`, 1/1 pass, wall 67.8s (criterion 2).
- `akrogon verify` on head `4f6962141990ab61fbb12f788cedbb0da065308f`: `verify leaf … green` (all `checks`, incl. `cheap`).

Red-first evidence (from plan.synthesis): `check c1-accept-pass-no-marker-red: 1` and `check c3-adsoff-pass-no-marker-red: 1` on the pre-product head, both failing on the stderr assertion with the marker line present.

## Criterion mapping

1. accept-pass passes, no marker line → `c123-consent-ad-signals` (`accept-pass: no reject-marker advisory on stderr`).
2. every *-fail fixture still fails named case; self-test and emdash green → `c123-consent-ad-signals` tokens, `c2-script-execution-gate-selftest`, `c2-emdash-simple-banner`.
3. adsoff-pass passes, no marker line → `c123-consent-ad-signals` (`adsoff-pass: no reject-marker advisory on stderr`).
4. no Babel parse of inline scripts, no orphan requires → `c4-grep-no-babel-pin` + `c2-script-execution-gate-selftest` (load proof).
5. LESSONS.md line gone + `Applied` trailer, same leaf diff → `c5-lessons-retired`.

## Wall time (minutes-size runs)

- `test:consent-ad-signals`: 0.72 min (42.94s).
- emdash simple-banner: 1.13 min (67.8s).
- `akrogon verify`: several minutes across the cheap gate, receipt green.

## Limitations / unverified

- No credential or paid-run surfaces touched; `grants: []` held.
- `merge_checks` not run — merge-turn receipt only.
- `package.json` untouched (Babel still used by sibling scripts, per plan D2).

## check.fix (2026-11-21): rejected merge `8fad6a7e-a39b-4534-a732-1a161172e4d2`

Recorded command and failing output (from `review-B.md` merge entry): `bun run framework:verify` on land run `fbd4fa8b-...` exited 1 (`check-verify-1795274033618-2510526.log`, motion-probe CDP timeout); unchanged-head retry exited 1 (`check-verify-1795274995177-2945566.log`, motion-probe passed; `test:form-delivery` `no_post` vs `missing_botpoison_field` at `verify-form-delivery.test.ts:207`; `hooks:selftest` `stop-excluded-worker.test.ts:746` exit 0 vs 1 and `capture-review.test.ts:76` null child status / 120s timeout). Rejected run base `3c82a850ed8dd1f815fe4adeaa5166dc72356355`, rejected head `625ca0895faca682d50b725b3218e810d608cfed`. `akrogon verify --attempt ... --known-red` judged `fail` (merge-base tree already holds a whole-green receipt `228ea02f-...`, so no base pass ran).

Refresh: `git fetch origin main` → `origin/main` still `3c82a850ed`; rebase a no-op, head unchanged at `625ca0895f`. No repair commits.

Reproducing commands (narrowest, run through run-check in the leaf worktree, on head `625ca0895f`, base `3c82a850ed8dd1f815fe4adeaa5166dc72356355`) — all green:

- `check repro-form-delivery: 0 implementation/check-repro-form-delivery-1795275170723-3558413.log` — `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`, 20/20 pass, wall 75.5s.
- `check repro-stop-excluded-worker: 0 implementation/check-repro-stop-excluded-worker-1795275183928-3634632.log` — `run-with-checkout-guard.ts -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/stop-excluded-worker.test.ts`, 31/31 pass, wall 9.0s.
- `check repro-capture-review: 0 implementation/check-repro-capture-review-1795275190834-3634634.log` — `run-with-checkout-guard.ts -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-review.test.ts`, 1/1 pass, wall 16.0s. The merge-time null-child-status/timeout case passes normally isolated.

Narrow reproducing commands green on the rejected head → no repair needed; the merge-time reds have no cause in the leaf's diff and did not recur isolated. Done-criterion proofs kept: leaf commits are patch-identical after the rebase (range-diff per review-B) and no upstream commit in `165294685e..3c82a850ed` touched the proofs' test, fixture, helper or runner inputs (`consent-ad-signals.test.ts`, `test:consent-ad-signals`, `test:script-execution-gate`, `simple-banner.test.ts`, `verification-gates`, `learnings/` all unchanged); `package.json` gained `test:markdown-leak-walker` and an `office-phone-set` file in `test:action-check`, neither a proof input. `akrogon verify` on committed head `625ca0895faca682d50b725b3218e810d608cfed`: green (`checks` = `cheap`; wall several minutes).
