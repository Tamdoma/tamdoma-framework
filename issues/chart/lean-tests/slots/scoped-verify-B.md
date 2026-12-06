# scoped-verify, slot B (blind)

Source: latest green land, run 524d4f7e (`rejects-swap-landed`, 2026-12-06 16:04-16:19Z), log `issues/open/framework-speed-wins/rejects-swap-landed/implementation/check-verify-1796573963125-1646549.log`. History: `issues/verify-runs.jsonl`, `issues/merge-attempts.jsonl`, commit bodies and `learnings/LESSONS.md` since 2026-11-06. No tests run.

## Picks

- Q1: (a) plus the 5 s rule, and end the kept-spine shield for every spine over 5 s, not only the ones that build. Reason: (a) alone leaves 2,151 s of slow work that builds nothing (W6).
- Q2: (a) changed. Cut first. Then the gate runs log-only (prints what it would skip, skips nothing) and is switched on per lane after 50 lands with no wrong skip. A change in `.claude/hooks/`, `_shared/`, `.claude/workflow/`, `package.json` or the lockfile runs every lane. No import closure (W3).
- Q3: (a). Add: `verify-area-collapse` is superseded under a new slug after the cuts. `slow-case-cut-landed` is already in plan.synthesis (W5), so retire it before it plans further.
- Q4: A's L1, L2 and L4 stay, with one change to L1. Replace L3 (a text scan) with two locks that cannot be talked around, and add a size ceiling. Detail below.

## Audit: the latest green land

- Wall: 912 s. Cheap 48.9 s (log:1080), core 849.0 s (log:4949), rerun of 6 named tests 5.8 s. This land was red on its first pass (core exit 1, log:4949) and green only after the rerun.
- Core's wall is one lane: `test:emdash-conversion` ran 849.02 s, the same as core. 1,985 of its 2,152 test-seconds build, boot or browse.
- CPU seconds are not recorded anywhere (W4). The nearest measure is test-seconds: 12,192 cases at 8,663 s plus 1,620 s of custom runners, 10,284 s in all, over 173 scripts.
- Build, boot or browser tests: 107 files, 396 cases, about 5,620 s, 55% of test-seconds. Other cases and runners of 5 s or more: 2,151 s, 21%. What survives both cuts: 11,689 cases, about 2,520 s, 25%. Of that, `hooks:selftest` holds 1,452 s.
- Method: a file counts when it or a file it imports directly names astro build, dev or preview, `startLocalEmDash`, wrangler dev, workerd, playwright, chromium or browser-owner. I count its cases of 1 s or more. Following imports all the way gives 72%, so 55% is the low end.

| Scope | Heavy files / all | Heavy cases | Heavy s / scope s |
|---|---|---|---|
| skill dev-build-emdash | 24 / 53 | 83 | 1,985 / 2,152 |
| skill dev-build-astro (with runners variant-parity 288 s, sb-hero-first-paint 288 s, version-migration 137 s) | 14 / 81 | 29 | 1,180 / 1,303 |
| `_shared` | 7 / 46 | 66 | 425 / 678 |
| workspace seo | 10 / 44 | 29 | 416 / 547 |
| skill dev-render-satellite | 13 / 44 | 66 | 353 / 722 |
| skill test-audit-satellite-network (one fixtures runner) | 1 / 14 | 1 | 325 / 328 |
| `.claude/hooks` (holds the blueprint tests) | 22 / 391 | 69 | 325 / 2,433 |
| skill test-verify | 3 / 20 | 13 | 261 / 405 |
| skill test-audit-design-impeccable | 5 / 8 | 10 | 172 / 178 |
| skill dev-cf-workers-deploy | 2 / 10 | 15 | 137 / 173 |
| skill arch-plan-satellite-network, and 4 more skills at 6 s | 6 | 16 | 38 |

## Challenge the operator

The case against, from the last 30 days: 912 finished merge runs, 388 red.
- Real bugs a build, boot or browser test caught: 5, about one a week. Two conversion bugs, the hero lost a paragraph and scripts never compared equal (2026-11-28, c1278f3458). Two races in the browser capture tool (2026-11-11, 38e75f1c57, and 2026-12-06, b3ea2a1b63). A dev server crash at boot (2026-12-01, 261cebc851). All five sit in code that itself builds, boots or drives a browser, so a small-input test cannot see them.
- Real bugs caught only because another area's test ran: 2. On 2026-11-24 a dev-build-astro change broke template scalars and a hooks spine caught it (fix 018d88fe15). On 2026-11-26 a workflow handoff lacked its dispatch id and the renderer deploy test caught it (93b904c25).
- Bugs that reached main because another area's test did not run: zero, because every merge runs everything. One cross-area bug reached main anyway on 2026-11-20 and the full verify missed it (`learnings/LESSONS.md:220`).
- Replay of Q2 (a) on the 60 red-then-fixed lands whose failing tests still exist: in 40 the gate would have skipped a failing test. 14 of the 40 were fixed by editing only the test. The first cross-area catch above is one it skips, because the spine reaches the script with `spawnSync`, not an import (`.claude/hooks/tests/extract-template-family-spine.test.ts:64-68`).
- The noise beside those 7 catches: after a red, 73 runs went green on the same commit (flake), 141 were red again, and 49 of 126 fixes edited only tests or fixtures.
- Cost of a miss: releases publish on every push to main with no tests (forks/merge-gate.md:19), so it reaches client checkouts at their next update. Technical-SEO fix alone serves 11 to 15 clients (forks/kept-set.md:23). Older: about 10 leaves passed on hand-written fixtures, then the first real end-to-end run found 17 defects (`learnings/LESSONS.md:102`).

Does it change the pick? Q1 no: 7 catches against about 380 noisy reds is a bad trade at every merge. It changes L1: "the first time" must also mean each time a leaf changes a tool that builds, boots or drives a browser (conversion, capture, local emdash), and each toolchain bump in the lockfile. That leaf runs the proof once. 32 of 494 lands touched dev-build-emdash, so this is rare. The sweep gate already works this way (`renderer-sweep-gate.ts:10-19`). Q2 yes: scoping as written skips the failing test two times in three, so cut first, gate log-only, shared roots run all. After the cuts a full run of what is left is about 4 minutes by my estimate (1,452 s of hook tests at 8 workers plus cheap).

## Q4: staying gone for good

- L1 (proof once, no test file) and L2 (small tests of crucial parts): keep, with L1's "first time" as above. "Crucial" is the named list (P rows and the four risk areas), or everything becomes crucial. Cost: none at merge. Misses: a change outside those tools that still breaks the built site. Way around: a seat reruns the proof in a fix loop, which burns the same tokens with no test landing.
- L3 (static scan): drop. Way around: 490 of 903 test files start child processes, so a build hidden behind a helper or a spawned script passes the scan. Replace with K1 and K2.
- K1, refuse at the tool: `run-verify-stages.ts` sets one flag, and the few shared launchers (browser-owner, `startLocalEmDash`, the astro build wrapper) refuse to start under it, with stub `astro`, `wrangler`, `workerd` and `playwright` commands first on PATH. The repo already runs tests "with tool stubs on PATH" (log title, chain recorded audit). Cost: one small leaf. Misses: a test that calls the tool by full path or loads its build API in-process. K2 catches those.
- K2, one time ceiling: every lane runs with the same per-case timeout, 10 s for a 5 s rule, and cheap fails any higher `--timeout=`. Today scripts raise it to 240 s, 45 s, 120 s and 30 s (`package.json:26`, `:47`, `:56`, `:57`). Custom runners run under `timeout`. Cost: a busy machine can push a 3 s case over, less so once heavy tests are gone. Way around: split one slow job into many short cases.
- K3, size ceiling: each merge run already records test file and line counts (898 files, 367,406 lines at the latest land). Cheap fails when an area's count rises unless the same diff raises that area's committed number with a reason. This reverses "counts, never gated" (CHART.md:12). Cost: friction on honest new tests. Way around: an agent raises the number, which the diff shows. Without K3 nothing stops 900 files becoming 2,000.
- L4 (akrogon skills): keep, as an extension of the filed Tamdoma/akrogon#187 to #189 (CHART.md:12), not a new seed. This is the source: leaves prove each criterion with a new test. No lock holds if plans keep asking.

## Asked of B besides the picks

- Kept spines Q1 removes (list: `issues/open/lean-tests/kept-spines/ISSUE.md:3-9`, forks/slow-tests.md:24): emdash `spine.test.ts` (129 s), `run-fixture-network.ts` (33.5 s), `media-intake-spine` (24 s), `schema-spine` (15 s), `thin-build.test.ts` (6.7 s), `csp-spine` (6 s) and the renderer sweep. Each needs a test per stage over recorded stage output. Kept spines (a) does not touch but that stay slow: factory-update runner (365 s), `ia-spine` (131 s), `client-voice-spine` (66 s).
- P1-P11 only-catchers: the row table is at `issues/open/lean-tests/test-trim/emdash-trim-area/design.md:173-183`. Its rows name hooks, gates and skill scripts, and no file maps a spine or a heavy test to a row. So I cannot name the only-catchers. Each re-cut leaf must check its files against the rows before it deletes.
- Framework-side only: yes. `run-verify-stages.ts` owns the stages and `AKROGON_BASE` is already read (`renderer-sweep-gate.ts:33`). akrogon is unchanged.
- V2: nothing left to share once no test builds a site. Close it as "measured, no change", which its Destination allows. V3: `verify-lane-ledger` is open. Two skip systems is one too many, so the framework gate replaces V3 and takes the ledger idea as its log-only phase. `verify-area-lanes` (check.review): let it land, its area roots become the scope units. `verify-area-collapse`: supersede.

## Wrong facts in the fork

- W1, fork:41: the gate is at `.claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts`, not `.claude/hooks/scripts/`.
- W2, fork:17: a blueprint is one `.md` file (`.claude/workspaces/website/blueprints/`), not a folder with tests. 391 of 903 test files sit in `.claude/hooks`, a shared root. Of the workspaces only seo has tests.
- W3, fork:17: "import closure, no hand list" does not hold. Tests reach other folders by reading files and spawning scripts (`.claude/hooks/tests/scratch-root-inventory.test.ts:22-30`, `integrations/tests/seo-spider-subroutines.test.ts:95-103`). 371 of 494 lands (75%) touch a shared root or `package.json`.
- W4, fork:34: no CPU time exists for a land. `merge-attempts.jsonl:1447` holds `pressure.cpu`, a pressure counter, not CPU seconds (my reading, unchecked).
- W5, fork:42: `slow-case-cut-landed` is in plan.synthesis with a worktree. `verify-area-lanes` is in check.review (`state.yaml:2`).
- W6, fork:21: the heavy chain empties, but 2,151 s of slow work that builds nothing stays (factory-update 365 s, `network-plan` 322 s, `fixture-weave-recorder-repair` 293 s, `phase-advance-replays` 164 s).
