# Bench final check: slot B

2026-12-03. Disagreements only. C5 and C6: none.

## C1. Three pages do not run side by side. The parallel job as written has no fan-out.

Evidence: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, section 8.2: `total_batches = ceil(total_units / units_per_agent_per_round)` with the default 8 (`.claude/skills/_shared/scripts/repairs-envelope.ts:43-50`, "else 8"). Three pages give `ceil(3/8) = 1` batch, so one agent writes all three in a row. Side-by-side agents start at 9 pages (2 agents) and 17 pages (3 agents).

Fix that stays small: the bench fixture sets `units_per_agent_per_round: 1`, which gives 3 agents with 1 page each. Write the limit into the baseline: real walks put up to 8 pages on one agent, so this job measures per-agent start-up cost and side-by-side time, not how context grows across pages in one agent.

## C1. The SEO-plan example is not the smallest stable case.

Evidence (existing captures, 5 runs each): `seo-planning-buffalo` 40.7k to 52.2k output tokens and 6 to 8 minutes. `seo-planning-national` 22.0k to 28.2k and 3 to 4 minutes. The relative spread is the same, about plus or minus 12%. Use `national`: half the cost per run, equally able to show a difference.

`unique-pages` is fine for the page-brief job (7 runs, 49.8k to 64.5k).

## C2. "A leaf reruns" costs more than needed. Make it per chart, and narrow the plumbing rule.

- Per chart, not per leaf. A chart such as lean-skill-text will have several text leaves. Five runs per touched job after each leaf multiplies the cost with no gain: 1a says every later chart reports against the scoreboard. Run the after side once when the chart's touching leaves have merged. A single leaf runs it only when that leaf itself claims a number.
- Plumbing. Signposts 3a asks plumbing for "existing replays + one thin real run per touched blueprint, early", not paired runs. Paired runs are the proof for "text a model reads". So a plumbing leaf should run the bench only when it changes what a dispatch loads or how batches are split (lean-batch-context). Other plumbing keeps the 3a proof and no bench run.
- Skip when the expected effect is under the spread. Unchanged runs differ by about 12% in output tokens. A chart that expects to move a job by less than that cannot show it with 5 runs and should not pay for them. It reports "below bench resolution" instead.

## C2. No job covers `dev-build-astro`.

Evidence: in the largest real session, `dev-build-astro` is the most dispatched skill, 60 of 370 dispatches (`jq` count of Skill `tool_use` by name). The opening map gives it 226 KB loaded per dispatch. None of the three jobs runs it, so lean-astro-lane cannot report against this bench.

This does not mean adding a fourth job now. lean-astro-lane's first leaf should capture its own smallest job on the old code, 5 runs, counted toward the cap, the same way lean-walk-control does for the walk slice.

## C3. Pin the Claude Code version. I support the challenge.

Evidence: the captures ran on 2.1.331 and 2.1.332 between 2026-11-24 and 2026-11-29. The installed version is 2.1.334 today. That is three versions in ten days. `~/.claude/settings.json` has `DISABLE_AUTOUPDATER` set to `0`, so updates are on. Without a pin, almost every chart that uses the bench pays for the before side again, which doubles its cost.

Limits:

- I did not verify how to pin. `claude` resolves to a wrapper at `~/.local/state/omarchy/agent-accounts/bin/claude`. The bench leaf must show a working pin before the baseline runs, or the baseline is wasted on the next update.
- A pinned version drifts from what consumers run. Re-pin on purpose at one named point (for example after lean-walk-control) and rerun the before side then.

## C3. The before side should be the latest recorded runs, not always the original baseline.

"Commit-independent setup" cannot hold: the commit changes with every chart. If chart 5 compares against the original baseline, it counts the gains of charts 2 to 4 as its own.

Rule that costs nothing extra: for each job, the before side is the most recent recorded runs of that job on the same model, effort and Claude Code version. That is the previous chart's after side, or the baseline if no chart has touched the job. The baseline stays as the session-wide reference for the total.

## C4. The cap of 60 will be reached. Say so, and tally tokens beside runs.

Rough demand, with the pin and per-chart runs: baseline 15, walk slice 10, astro job 10, then after sides for lean-batch-context (3 jobs, 15), lean-skill-text (2 jobs, 10) and one or two more charts (10). About 70. So the cap is a stop that will fire once, late in the session. That is fine as a check, but the operator should hear it now.

Token scale, from the same-case captures: `unique-pages` about 58k output and 3.4M cache-read per run, `seo-planning-national` about 25k and 2.3M. If the parallel job is about 60k, the baseline's 15 runs are about 0.7M output and 40M cache-read tokens. That is about 3.5 times the whole framework-lean charting session of seat B (200k output, 20M cache-read, per the brief). Sixty runs are about 2.9M output tokens.

Runs differ in size by more than 20 times (5.5k to 141k output in the captures), so a run count alone hides the cost. Record output and cache-read tokens per run in the tally, next to the count.
