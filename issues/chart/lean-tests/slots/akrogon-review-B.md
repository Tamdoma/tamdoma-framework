# Route akrogon proposals L1-L7, slot B

2026-12-05. Checked on framework `49106eb475`. Times are from the last merged verify log (`issues/open/lean-tests/test-cuts/satellite-render-test-audit/implementation/check-verify-1796454253573-3835749.log`).

## Measurements

- M1 · Lane walls in that run: cheap 35 s, core 611 s. `test:emdash-conversion` 611 s, `framework:core-lane-b` 459 s, `rest-c` 446 s, `rest-b` 387 s, `rest-a` 338 s, `rest-d` 331 s, `hooks:selftest` 218 s, `test:variant-parity` 186 s (inside rest-d), `test:sb-hero-first-paint` 179 s.
- M2 · With emdash skipped the wall is lane-b: about 8.2 minutes, not 6.5 (akrogon B) or 1 to 2 (akrogon C). Skipping selftest, hero paint or variant parity saves no wall time.
- M3 · 521 merged leaves since 2026-11-03 (`issues/merge-attempts.jsonl`, `git diff built_on tested_top`): 6.0% touch `dev-build-emdash`. 54.9% touch emdash's real inputs (emdash, `dev-build-astro`, `dev-cf-workers-deploy`, `_shared`, `package.json`, `bun.lock`). 56.6% touch `.claude/hooks`. 13.6% touch none of these nor satellite-network.
- M4 · Emdash tests reach code outside imports: 22 of 38 top-level test files spawn a process. The folder names `dev-cf-workers-deploy` 87 times, `dev-build-astro` 85, `_shared` 58.
- M5 · History scan: one `git log --name-only` pass over 14,503 commits takes 6 s. Rule "fix commit touching a test and a source file, or subject says reproduce, regress or red" flags 495 of 946 live test files, 357 before 2026-11-12. It finds 4 of akrogon C's 5 cited commits.
- M6 · `chain-timeout.test.ts`: 14.5 s and 62.5 s. Same pattern elsewhere: "startLocalEmDash resolves a start slower than 30 s" 73.9 s, form-delivery "c2 … after the deadline" 15.4 s.

## Proposals

- P1 (L1) · True: `issues/config.yaml` says `implement: subagents`. Nothing in framework depends on leaf workers: `git grep` for worker terms outside `issues/` and `learnings/` finds only unrelated fixtures, and leaf seats are pi and codex (`~/.akrogon/config.yaml`), so no framework hook sees them. Akrogon accepts `inline` (`src/config.ts`, enum). The flip is not the resume condition as written. The pending step waits for the akrogon merge, and that merge changes nothing in framework: it keeps other repos on subagents (solo-leaf-implement Off route, signpost 4a) and adds no leaf-size rule. Place: lean-tests `forks/cut-rule.md`, finding on the 2026-12-05 item 2, and the CHART pending step. Q1.
- P2 (L2) · The gate fails closed on three things only: base unset, git diff failed, unreadable `runtimes.json` (`renderer-sweep-gate.ts`, `computeSweepTrigger`). Unknown edges do not trigger. Its header says "Scan notes never trigger", and the last merge printed a note and skipped. It follows relative imports, `require` and literal dynamic imports. That fits frozen folders, not emdash (M4): spawned builds and lockfile changes are invisible, so a safe emdash gate needs a hand-kept path list. The operator rejected that on 2026-10-08 (`issues/chart/verify-speed/CHART.md`, "No dependency map or selector"). It also breaks the Destination proof: the emdash four-stage spine (`dev-build-emdash/test/spine.test.ts`, 101 s) runs inside the gated script. And flaky item 2 forecloses "emdash out of default verify". Place: `forks/cut-rule.md`, finding against 4a. Q2.
- P3 (L3) · Already covered. Cut-rule 1a says "Whole files with no keep reason go" and builds the catch record from failing titles, leaf records and listed unmatched titles. The 2026-11-12 start is right. The history scan is an addition and it is cheap (M5), but it flags half the suite because every fix leaf writes a red-first reproduction. As a keep reason it would undo 1a. Signposts 3a ("Proofs are records, not new permanent tests") and regrowth 1a already say a reproduction of a fixed bug is not kept by default. The restored render cases stay under 1a's silent-wrong-result clause. Place: `forks/cut-rule.md` finding. Use: each area's delete list shows the flagged commit subjects per file for the one reviewer. No question.
- P4 (L4) · True. `settings.json` holds 19 hook commands. A Read fires `pretool-read.ts` and `posttool-read.ts`, and the second only calls `refreshLease`, which the first already called. Lease writes are throttled to one a minute (`LEASE_REFRESH_THROTTLE_MS`). The session lease is walk state. Place: lean-walk-control intake. No lean-check-classes fork names it. No question.
- P5 (L5) · The fact is true, the conclusion is wrong. Leaf seats are pi and codex, so `.claude/hooks` run in no leaf. That is by design: the hooks control client walks in Claude Code. "A home pi also runs" matters only if walks move to pi, and no chart plans that. Akrogon C's "keep only security, destructive and approval gates" is a Destination option for lean-walk-control. Place: that chart's intake, with the gate list waiting for N3. No question now.
- P6 (L6) · True (M6). The limits are 12 s and 60 s (`chain-test.ts`) and the test sleeps past them. Both tests sit in `test:satellite-network` in lane-b, the lane that sets the wall once emdash is split (M2). They hold a 1a keep reason (crash and kill), so they are shortened, not deleted. Place: the 4a lane-split leaf, as named scope with the two other deadline waits. A leaf decides the mechanism, with one planted break of tree cleanup and one of caller wiring. No question.
- P7 (L7) · True, and already decided. `launchTestBrowser` starts one Chromium per call. test-cost took "one browser per lane/file with a fresh context per case/route" on 2026-10-13 (`issues/chart/test-cost/forks/browser-cost.md`). Today 8 test files and 13 scripts call it. No record holds launch counts or seconds, and the slowest tests are builds, server starts and deadline waits. Place: finding in `forks/flaky.md` for the leaf that owns the serial group, which measures first. No question.

## Operator questions

Q1 · Does framework switch to `implement: inline` when lean-tests resumes?

- O1 (recommended) · Yes. Resume when akrogon's `implement-seat-restart` and `inline-plan-steps` are merged and the key is flipped in the same step as `akrogon unpause`. The 60-minute cap of 4a is the only leaf-size rule. Cost: one line. Risk: akrogon's proof is one fake case plus its own history (delegated leaves used about twice the tokens, akrogon `map-B.md`, not rechecked). Catch: review by slot B, merge verify, and a one-line revert.
- O2 · No, keep workers. The hold then ends on the akrogon merge with nothing changed in framework.
- O3 · Wait for akrogon's 15 inline leaves. Weeks of hold.

Q2 · "Full verify at merge stays": keep or change?

- O1 (recommended) · Keep. The 4a split leaf gives the same 8 minutes on every merge that a gate gives on at most 45% (M2, M3). P6 then shortens lane-b. Nothing is skipped.
- O2 · Gate `test:emdash-conversion` by a path list, with its spine moved to always-run. Saves host load, no wall time after the split. Risk: an input missing from the list ships untested, and only a later merge that touches the list catches it.
- O3 · Select every lane by path. 13.6% of merges skip all heavy lanes. It needs the dependency map rejected twice.

## Research

- S1 · Every, Compound Engineering plugin guide "CI coverage and efficiency", last updated 2026-11-17, https://every.to/compound-engineering/guides/ci/. Quote: "Broad guards that scan multiple skills and repository metadata stay in baseline; an import graph alone cannot capture their dependencies." Their replay of 50 commits "selected baseline only for 10, some expensive groups for 9, and full coverage for 31". A Bun skills repository like this one, and 62% full fallback is close to M3.
