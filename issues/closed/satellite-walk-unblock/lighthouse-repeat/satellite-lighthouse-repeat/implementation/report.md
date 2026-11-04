# Implementation report: satellite-lighthouse-repeat

Serial-solo run (plan's every wave holds one unit); A implemented directly, no workers.

## Base and head

- Base: 96998448691a551a577187c5fa1bb36202e498c9 (`AKROGON_BASE`; `origin/main` at refresh, branch already up to date — no commits moved).
- Head: 4f6f32e783acc6ad13284fcf586595f841b508c8.

## Changed files and reasons

- `e3a9c90ca8 feat` — `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `LighthousePageScores` + optional `runs` on `LighthouseRecordedOutput.pages[]`; `missedLighthouseFloors`/`lighthouseRunMeetsFloors` single-run rule; `lighthouseNoindexBySlug` extracted; `lighthousePageRun` extracted unchanged; `runLighthouse` reruns a page while no run meets every floor, cap 3, records `runs`, keeps passing/last run's `scores` and that run's `user_agent`; `checkLighthouse` fails a page only when no run passes, naming every run (`path#N:key` with `runs`, unchanged `path:key` without). `kit/quickref.md` and `subroutines/validation/check-lighthouse.md` describe the repeat rule.
- `c64090f38b test` — `run-fixtures.ts`: queue lighthouse stub + six `lighthouse repeat:` cases (planning commit).
- `d0db0e09ee test` — `run-fixtures.ts`: corrects two wrong expectations (C1 second run emits 90; C4 page-2 hits the cap → 3 failing runs named `#1-#3`, 4 calls).
- `4f6f32e78 test` — `run-fixtures.ts`: braces the queue `forEach` for lint `useIterableCallbackReturn`.

## Proof results

All on head 4f6f32e783 (run-check keeps `framework:verify:cheap` inside `akrogon verify`):

- C1 `lighthouse repeat: until a run meets every floor`: `check lh-repeat-all: 0 implementation/check-lh-repeat-all-1793516570730-1119981.log` — collect output: `scores.performance === 90`, `runs` = `[80, 90]`; check-lighthouse passes after exactly 2 calls.
- C2 `...fails after three runs and names every run`: same log, PASS — `LIGHTHOUSE_FLOOR_FAILED` names `index#1/#2/#3:performance`, argv 3.
- C3 `...never combines categories across runs`: same log, PASS — halt despite complementary runs, names `index#1:seo`, `index#2:performance`, argv 3.
- C4 `...noindex page exempts seo on every run`: same log, PASS — noindex page with only seo below floor passes in one run; with perf below floor it fails naming `page-2#1-#3:performance`, never `seo`, argv 4.
- C5 `...page meeting every floor runs once`: same log, PASS — argv 1.
- C6 `...unparseable second run halts LIGHTHOUSE_RUN_FAILED`: same log, PASS — RUN_FAILED after 2 calls, not counted a run.
- C7 `...recorded runs replay names every run` + legacy scores-only replay: `check lh-repeat-all: 0` (new case) and `check review-b-full-audit: 0 implementation/check-review-b-full-audit-1793516771836-1195681.log` — the full `bun run test:audit-satellite-network` on this head, 232 fixture cases + 87 bun tests, 0 failures, covering recorded `LIGHTHOUSE_FLOOR_FAILED`, the noindex recorded cases and `LIGHTHOUSE_RUN_FAILED`. Earlier claim source corrected: `check lh-regression: 0 .../check-lh-regression-1793516481565-1063620.log` covered only lowercase-named lighthouse cases; its `--only lighthouse` filter SKIPs the capitalized legacy cases and does not prove them.
- `akrogon verify` on head 4f6f32e783: `verify leaf 4f6f32e783acc6ad13284fcf586595f841b508c8: green` (runs configured `cheap` = install + own-modules + `framework:verify:cheap`).

Red evidence at base is in `plan.md` "Red evidence" (runs C1-C7 including the two temporary-break reds, all cited logs under `implementation/`).

## check.fix repair (2026-11-01)

Fix F1 (review-B, Handed to A): proof-command correction under plan.synthesis's proof-command rule. No code or test changed; the branch stayed at 4f6f32e783 (rebase refresh: up to date with origin/main 9699844869).

- Old command (C1): `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'repeat until a run meets'` → new: `--only 'until a run meets'`. Reason: the runner's case-sensitive `name.includes(ONLY)` matched zero cases (`error: --only "repeat until a run meets" matched no fixture cases`, `check review-b-c1-planned: 1`). Guard evidence: the new filter selects the identical C1 case — green `check review-b-c1-selected: 0` and re-confirmed `check fix-c1-selected: 0 implementation/check-fix-c1-selected-1793517013464-1415017.log`; the deliberate break still fails as recorded in C1's base red `check lh-repeat-c1: 1` (same case name, base tree) and B's read-back of the red logs.
- Old command (C7 legacy replay): `--only lighthouse` filter → new: `bun run test:audit-satellite-network`. Reason: case-sensitive filter SKIPs the capitalized legacy cases it was claimed to prove (`LIGHTHOUSE_FLOOR_FAILED`, `sitemap noindex flag exempts only the seo floor`, `LIGHTHOUSE_RUN_FAILED`). Guard evidence: the full suite runs those cases and all new cases — `check review-b-full-audit: 0` (232 fixture + 87 bun tests, 0 failures); the suite still turns red on a failing case by construction (nonzero on `fixture failures`), same runner semantics as every other fixture run.
- plan.md updated: C1 command line, C7's regression reference and the Regression checks section corrected; correction recorded under Implementation notes.
- No product or test edit, so no criterion proof or `akrogon verify` rerun was needed — the latest `akrogon verify` receipt on this exact head (4f6f32e783) stays green and untouched.

## Known limitations / unverified

- `runs` carries scores only (per plan's open limitation); `user_agent` stays paired with `scores`.
- A recorded file whose `runs` disagrees with `scores` is trusted input; verdict reads `runs` when present.
- Integration mode (`--integration`, real lighthouse binary) not exercised; stub drives the same `commandResultAsync` seam.
- No operator blockers, no env requirements, no known-red filings: every red during the pass traced to the leaf's own diff (two wrong test expectations, one lint) and corrected.
