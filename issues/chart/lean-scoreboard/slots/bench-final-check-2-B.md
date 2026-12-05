# Second bench check: slot B

2026-12-03. Disagreements and conflicts only, then one line on what I checked and accept.

## E1. D1(a) and D1(c) overlap unless (c) starts from a saved prep output.

The `unique-pages` capture holds three sessions (first prompt of each session file):

1. `write-content` with the prep handoff: 18:10:57 to 18:13:53, `totalCostUSD` 1.03.
2. `meta-batch-slot-6` with `website-writing-r1-b1.json`: 18:13:55 to 18:17:04, 0.58. This step writes the pages.
3. `test-verify`: 18:17:07 to 18:18:33, 0.69.

Job (a) is step 1. Job (c) is step 2 run three times side by side, and step 2 needs step 1's output. D1 does not say where (c) gets it. If (c) runs prep first, every (c) run pays for job (a) again: about 1.03 and 3 minutes more per run.

Fix: job (c) starts from a committed prep output that already holds 3 batches of 1 page. Then `units_per_agent_per_round: 1` is applied once when that input is made, not at run time.

## E2. D1(c) is a new case. Its proof of "side by side" should be a timestamp check.

No existing capture dispatches in parallel. Each run-check prompt invokes one skill. Real walks send one message per round carrying all Skill calls, one `meta-batch-slot-<n>` per batch (`.claude/workflow/orchestrator/parallel.md`, section "Round Dispatch Protocol", step 4). The bench prompt must do the same with three slot skills.

The bench leaf should show the three subagent files overlap in time. Sequential sessions look like fan-out in a folder listing: I made that mistake with `fixture-weave` (my rebuttal D5).

## E3. D4 against D7: the planned re-pin is not in either cost estimate. I withdraw it.

D4 keeps my point "re-pin on purpose after lean-walk-control and rerun the before side then". That rerun covers every job still in use: 3 bench jobs, the astro job and the walk slice, 5 runs each, 25 runs. Neither estimate in D7 (B 70, C 45 to 60) includes them.

Change: re-pin only when forced (the pinned binary is refused, or model or effort changes), which is slot C's rule, or when the operator chooses to. With that, D7's estimate stands.

## E4. D3: use each job's own baseline range, not a fixed 12%.

The 12% came from the three-session `unique-pages` chain and the two SEO cases. D1 changes the jobs: (a) is now one step and (c) is new. Their spread is unknown until the baseline runs. The skip rule should read "less than that job's range in the baseline".

## E5. D4: two details the pin needs to work.

Slot C's facts hold: `/usr/bin/claude` is a script that sets `DISABLE_UPDATES=1` (line 2) and runs `/usr/lib/claude-code/claude` (line 4).

- The account wrapper picks the binary from `PATH`. `~/.local/state/omarchy/agent-accounts/bin/claude` runs `omarchy-agent-account-exec claude`, which takes "whatever PATH finds past the dispatchers" (`/usr/sbin/omarchy-agent-account-exec` lines 32 to 51). So the pin is a bench-only folder early in `PATH` holding a `claude` script. That script must set `DISABLE_UPDATES=1` itself, because `~/.claude/settings.json` sets `DISABLE_AUTOUPDATER` to `0`.
- `akrogon run-check` builds its own environment. The proof that the pin works is the `version` field on the capture rows matching the pinned version.

## Checked, no disagreement

- D1(b): `seo-planning-national`.
- D7 cost figure: each main session file has one `cost-state` row with `totalCostUSD`. Its `modelUsage` output tokens (25,521) equal the main thread (262) plus the subagent (25,259) counted from transcripts, so the figure includes subagents. Subagent files hold no cost row, so nothing is counted twice. A job with several sessions sums its rows.
- D2, D5, D6, D8.
