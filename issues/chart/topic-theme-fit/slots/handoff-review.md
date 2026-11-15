# Handoff review: topic-theme-fit

Written by A (door t3k) 2026-11-13 under full autopilot and answered by A. Grant approvals stay the operator's: the paid recording below is the one you approved on 2026-11-13 (`c4 ... 3a`).

This review settles whether the three leaves go to the build line as drafted. Together they make each satellite site's topic pages fit the theme you wrote for it (`persona_angle`, `target_keywords`), and they let your paused network `dream-spine-aurora-co-2026-11` get the fix through a replan. You chose the rules on 2026-11-13: refuse a site that is still short, require the ownership record on networks that are not live, one paid recording, and "loosen the themes".

Tree, in the registered repo `framework` (/home/ivan/Work/infra/tamdoma/framework):

```text
issues/open/topic-theme-fit/
  ISSUE.md                         seats: claude-opus-5-5 medium (a, b)
  topic-stock-contract/            brief design readiness state
  theme-owned-research-plan/       brief design readiness state
  predeploy-topic-stock-refresh/   brief design readiness state
```

Scope and order:

1. topic-stock-contract, no wait. The planner draws each site's topic pages only from that site's own records, when an ownership record is supplied. A short site's refusal names the site, the page kind, how many are needed and how many it has.
2. theme-owned-research-plan, waits on topic-stock-contract and on humanizer-refusals (other chart, framework-check-review). A model decides once for the whole network which records fit each site, read broadly. A plan for a network that is not live needs that record. One paid recording proves the model does it right.
3. predeploy-topic-stock-refresh, waits on theme-owned-research-plan. A planned, never-deployed network gets themed records and the ownership record through research, then the existing replan rebuilds its plan. No config edit.

Source Tamdoma/tamdoma-framework#583 in every leaf's `sources`; it closes when the issue completes.

Your choices it carries: fit 1a to 4a (A's, 2026-11-11), shortage 1a, 2a, 3a and "loosen the themes, don't make it too strict" (yours, 2026-11-13). Your theme correction was checked by B, C and D in three rounds; their fixes are all in (forks/fit.md, corrected B1, B8, new B13).

Grant (theme-owned-research-plan): the recording you approved. At most 2 runs of `record-topic-ownership.ts`, one Claude session each (claude-opus-5-5, medium), each stopped by Claude at USD 4, USD 8 in total, 30-minute timeout. Web searches use general topic words only. Session budget: inside your USD 15 cap (needs row N1). After the leaf review three effects you did not see in words are added for your approval as needs row N11: one temporary trust entry in your `~/.claude.json` that the recorder removes at the end, GET requests to the public pages the searches return, and bun's package cache filled on this host.

Seats: ISSUE.md sets both seats to claude-opus-5-5 medium, as your N1 answer asks for every issue with a paid proof.

Route: lifecycle. The direct route is not offered under autopilot.

Live runs:
- theme-owned-research-plan criterion 4: 1 session, at most 2 if the first fails, one at a time because the second runs only after the first has failed. Estimate: about 15 to 30 minutes per session; worst case 60 minutes if both hit the timeout. Timeout basis: `SESSION_TIMEOUT_MS = 1_800_000` in `.claude/workflow/scripts/lib/session-trace.ts`. No measured case exists for an Opus research session with a search. Existing machinery: `createReplayConsumer`, `launchSkillSession`.
- The other two leaves: none.

Pre-existing parts per criterion:
- topic-stock-contract 1 to 3: the existing pool build parity gate and prospective draw (code read at 7f6b9be9a4); own tests. 4: the five existing refusal codes and `POOL_DRAWS_FAILED` (shortage R1, R2, code read). 5: the existing planner, anatomy and pool suites at 7f6b9be9a4 (run 2026-11-13, result in forks/shortage-and-recording.md F-HEAD).
- theme-owned-research-plan 1 and 2: `networkLiveStatus` and research `--check` exit 4 (code read, fit R7, shortage R5). 3: the main test network and the pilot snapshot plan today (fixture network test, shortage R10). 4 and 5: the `--max-budget-usd` flag (proof "claude --help" on 2.1.323; the stop itself waits for the N10 probe), a real research session with search (proof: the 2026-10-18 pool recording), the consumer trust write (proof: satellite-replay-consumer test, 9 pass), and the budget field from humanizer-refusals (`blocked-by`).
- predeploy-topic-stock-refresh 1 to 4: the closed predeploy-replan route and walk (issues/closed/predeploy-replan), citations-only recorded research (fit R6); own tests.
- Cut: nothing.

Usage (chart-usage.ts): `chart topic-theme-fit - operator wait 64.3 min, operator turns 2; A=148187, B=73009, C=28186, D=13579 output`. Outcome: done.

Checks: `akrogon pull` ok (17 open issues). Seeds: #583 is this chart's own source (full match, A confirms); #619 (test:satellite-network-plan fails in consumers) touches a suite these leaves change, recorded only. Presence check, preflight and collision check run before the write.

Wait: the paid recording relies on Claude stopping a session at the dollar cap. That stop is not yet observed on the installed Claude 2.1.323. The probe that observes it is needs row N10 (pending your approval, asked for framework-check-review). This chart's handoff waits on the same row, and on N11 (the wider recording effects); no second probe is asked.

Recorded for you, outside this chart: `test:satellite-fixture-network`, part of the cheap check every merge runs, fails at HEAD 7f6b9be9a4 in deploy preflight with `SITEMAP_FINALIZER_STALE`. Until someone fixes it, no leaf in this repo can merge.

### 1 · Hand off these three leaves as drafted, once N10 and N11 are settled?

What happens: after you approve N10 and N11 and the probe shows the stop, framework-check-review hands off first (it holds humanizer-refusals), then these three leaves are written. topic-stock-contract can start at once; the other two wait their turn.

- **1a (recommended)** Yes, after B, C and D review the drafts as builders. Reason: all your choices are settled, every free proof passed, and the order follows real dependencies only (signpost 1a: remove the whole class of off-theme picks).
- **1b** Hold the chart. Nothing is written.

Pitfalls avoided: a missing ownership file can never quietly bring back the old draw, because not-live plans refuse without it and live networks are told apart by the shared live test. A runaway paid session is stopped by Claude's own dollar cap, which is observed before handoff.

### 2 · Where does the dollar-cap launch option come from?

The recorder needs `claude -p` started with `--max-budget-usd`. The launcher (`buildArgv` in `session-trace.ts`) cannot pass it today. humanizer-refusals, drafted in framework-check-review, already adds exactly that option and keeps the cost record when a session stops at the cap.

- **2a (recommended)** Use humanizer-refusals' option: theme-owned-research-plan lists it in `blocked-by`. Reason: one part instead of two copies of the same change (your 2026-11-12 words: do more with less). Cost: the research leaf waits until humanizer-refusals merges.
- **2b** theme-owned-research-plan adds the option itself. Cost: two leaves change the same lines, and the second to merge has to undo or merge the first.

Reply `1a 2a`.

Challenge check
No consultant disagreement is left on the picks; the leaf review by B, C and D follows. A practitioner could object that a model judging fit can drift between runs; the free replay pins one reviewed recording, and later research runs are checked only for function (B5), which is the cost you accepted with fit 1a. A practitioner could also say the USD 4 stop is a guess; it is a ceiling, not an estimate, and no like-for-like cost figure exists.

## Taken

A's picks, 2026-11-13, under full autopilot, not operator words: 1a, 2a. Reasons: 1a, every fork is settled and the only open items are N10 and N11, which the operator owns (signpost 1a). 2a, one shared launch option instead of a duplicate (signpost 3a and the operator's 2026-11-12 words "do more with less"). Rejected: 1b, nothing to hold for beyond N10; 2b, a duplicate change to the same function.

## Wait cleared, 2026-11-13T20:35Z

N10 and N11 supplied 2026-11-13T20:29:43Z. The N10 probe ran 2026-11-13T20:31:40Z on claude 2.1.323: exit 1, result JSON subtype error_max_budget_usd, total_cost_usd 0.1518 on a USD 0.01 cap, so the stop comes after the turn in progress. Cited as proof P-HR5 in theme-owned-research-plan/readiness.yaml, with the one-turn overrun stated in the grant's effects. humanizer-refusals is written (issues/open/humanizer-retirement/humanizer-refusals). Pull, seed check (no new match beyond #583), presence check (no gaps on all three drafts), `akrogon preflight` (exit 0) and collision check (none) passed before the write.
