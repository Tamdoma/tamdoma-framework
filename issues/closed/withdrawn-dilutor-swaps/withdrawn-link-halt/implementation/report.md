# Implementation report: withdrawn-link-halt

Serial-solo implement (one unit in plan.md → A implemented directly, no workers).

## Changes

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (commit 5b1bfc3c7):
  - `updateFindings(buckets, site, cycleId, ideas, withdrawn, covered)` — new params. `dilutor_choice_stale` emits only for a non-empty, withdrawal-free candidate list and covers `idea.slugs ?? swapSources(...)`; `dilutor_swap_pending` emits only for a non-withdrawn `choice.dilutor_url`/`outcome.dilutor_url` and covers each emitted (slug, replace_url) row.
  - `withdrawnRows(sites, peerIds, artifactRoot, config, withdrawn, covered, deployed)` — scans `bodyLinks` of manifest pages (affected via `siteBody`, peers via `readBodyFile` on a parsed manifest), skipping covered keys; rows per (url, site) with sorted pages and `deployed` flag.
  - main: `withdrawn`/`covered` sets built after `loadInputs`; rows appended after `deployed` resolves; halt `WITHDRAWN_DILUTOR_LINK` (printed `VERIFY_`-prefixed) when `buckets.size === 0`, after the overlap halt; `dilutor_withdrawn:` lines in verify.log every run. Remedy: `run predeploy-dilutor-swap.ts <network_id> <url>` for never-deployed, `publish cadence` for deployed.
- `.claude/workspaces/seo/satellite-network/runbook.md` — documents the halt, its coverage rule and remedies.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (commit e4de11491, planning pass): new `withdrawn link halt` describe, 6 tests.

## Criterion → proof

All bun fixture tests, seconds, in-process `runMain`, no model/spend.

| Criterion | Test | Command | Commit | Result |
|---|---|---|---|---|
| 1 | T1 `a body link to a withdrawn URL halts…` (never-deployed + read-only peer + metadata-only non-hit) | `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'body link to a withdrawn'` | 5b1bfc3c7 | green (`check withdrawn-tests: 0 …/check-withdrawn-tests-1794148381373-1985081.log`) |
| 1 | T1-deployed `a deployed site's uncovered withdrawn link halts with publish cadence…` | same file, `-t 'deployed site'` | 5b1bfc3c7 | green (same check) |
| 2 | T3 `an emitted actionable dilutor_choice_stale or dilutor_swap_pending covers…` | `-t 'withdrawn'` | 5b1bfc3c7 | green (same check) |
| 3 | T4 `rejected NO_REPLACEMENT_CHOSEN` | `-t 'withdrawn'` | 5b1bfc3c7 | green |
| 4 | T5 `empty, tainted or withdrawn-selected repairs emit nothing…` | `-t 'withdrawn'` | 5b1bfc3c7 | green |
| 5 | T6 `a pending idea exempts only its own group…` | `-t 'withdrawn'` | 5b1bfc3c7 | green |
| 6 | T1/T5/T6 run-1 assertions (repairs emit + `dilutor_withdrawn:` log rows, no halt); clean-run side = existing AC7.1 | suite run | 5b1bfc3c7 | green |

`check withdrawn-tests: 0` — 6 pass on `-t 'withdrawn'` filter.
`check verify-network-suite: 0` — 150 pass, 0 fail on the whole touched file: `/home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-verify-network-suite-1794148385349-1986562.log`
`akrogon verify` — `verify leaf 5b1bfc3c7…: green` (receipt by command).

## Deliberate break

Recorded at planning: temp edit giving a pending `dilutor_refresh` a URL-level site-wide exemption broke T6 at its coverage assertion (`check t6-sibling-violating-red2: 1`), matching the chart's intended break; edit discarded before the test commit.

## Base/head

- Base (AKROGON_BASE): 654ed8b6a2; rebase onto origin/main at implement start: already up to date.
- Head: 5b1bfc3c7 (test commit e4de11491 + implementation commit).

## Notes

- No env/credential requirements (`env_names: []`, no `Missing:` lines).
- Proof commands unchanged from plan.md; no correction needed.
- Known limitations: none; all six done-criteria have green proof on the committed head.

## 2026-11-08 check.repair F1

Head: `03d6c3fa786c6e6f1c74d55c8e237c420a9f913a`. Test commit: `bc3bb8894522c0566e215ca6e949715c070c2355`.

Page repair briefs now exclude withdrawn replacements from pending-choice projection and applied outcomes, so unrelated same-page repairs can assemble without performing a suppressed swap. The new regression uses real verify and assembly with both outcome states. The original product code fails it on the swap requirement, and the repaired code passes unchanged expectations. Full evidence and fixture preparation are recorded in review-B.md.

`check b-f1-proof-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-b-f1-proof-red-1794149017966-2378348.log`

`check b-f1-proof-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-b-f1-proof-green-1794149031062-2386350.log`

`check verify-network-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-verify-network-suite-1794149042151-2391674.log` — 151 pass, 0 fail, rerunning every original criterion proof through the planned unfiltered suite command. No test expectation, proof command, live action or design decision changed. No handoff to A is needed.

`akrogon verify` is green on `03d6c3fa786c6e6f1c74d55c8e237c420a9f913a`, receipt `ee03e9fd-5e7d-4a57-9732-b015ff0e2ff0`, setup 0 and cheap 0. Kept gate output: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-cheap-1794149084452-2406503.log`. Worktree clean. F1 resolved, ready for merge.
