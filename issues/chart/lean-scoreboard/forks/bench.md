# Bench: which fresh runs measure speed and tokens, and how many

## Question

1. Which fresh test runs measure minutes and tokens before and after each later chart's change?
   - 1a (rec) A small fixed bench now: two single steps that real walks use most (a writing brief, SEO planning) plus one real parallel batch phase. A multi-phase walk slice is built and first run on the old code by lean-walk-control's own first leaf.
   - 1b A 3-5 phase slice per top blueprint now, crossing phase advance and one batch phase (C).
2. How many runs per side, and when does a change count?
   - 2a (rec) 5 runs each side on the same inputs and pinned setup (model, effort, Claude Code version, commit); a change counts when the middle of the paired differences is larger than the normal spread between unchanged runs.
   - 2b 3 runs each side; only very large changes count.
3. Whose client runs go into the real-run stop count?
   - 3a (rec) This machine only, with the limit written into the baseline.
   - 3b This machine plus the other machines that run client walks, named by the operator.

### Carries

Signposts 1a, 3a, 4a with the deterministic-code rule and the eleventh-message correction, 8a (forks/signposts.md). Split chart 1 (issues/chart/framework-lean/forks/split.md). Standing paid grant 2026-11-23 3b. N4, N6. Merged map: slots/map-merged.md with "After rebuttals".

## Findings

- Blind notes for these questions are the map returns: the map brief asked each slot for a position on sources, bench, runs and noise (slots/map-brief.md questions 1 and 5). map-A.md K1 K5, map-B.md K1 K5, map-C.md Fork 1 Fork 5; rebuttals map-rebuttal-B.md D3-D7, map-rebuttal-C.md 4.
- Positions: 1a (B after D5, D7; A); 1b (C). 2a (B; C at 5 paired after rebuttal 4; A had 3). 3: B raised it (Q2), none picked.
- Evidence: run-check captures are single-skill steps, no fan-out, no phase advance (B F19, C 5); same-case spread 6-8 minutes, ±12% output tokens in stable cases, 2x in others (B F20); fan-out 2.2-2.5x, peak 21 in real sessions (C); nothing of a client run reaches GitHub (F6); top-level transcripts kept about 30 days (E4).
- Research: Ariño de la Rubia and Pafka, 2026-09-27, https://arxiv.org/abs/2609.33812 (three-run comparisons ranked the weaker setup first 28-44% of the time; cost swung 4.6x between identical runs) (B); Hardy et al., 2026-09-30, https://arxiv.org/abs/2610.00651 (compare only inside one fixed setup) (B); Husain and Shankar, 2026-09-18, https://hamel.dev/blog/posts/evals-faq/ (start from real traces) (B,C). No in-window source on fan-out wall clock (B).

- Final shape after the operator's "small but meaningful" (checks: slots/bench-final-check-B.md, -C.md, bench-final-check-2-B.md, -2-C.md), pending the operator's cap and one last check:
  - S1 Jobs at smallest real size: page brief as one single skill step (C); SEO plan on `seo-planning-national` (B,C; recorded totalCostUSD 1.50-1.98 per run, A checked); a parallel job of 3 pages, one per agent, started from a committed prep output holding 3 batches of 1 page so it never re-pays for the brief step (B E1); its proof of side-by-side is that the three agent files overlap in time (B E2). Real walks put up to 8 pages per agent; the baseline records that this job measures start-up and side-by-side time only.
  - S2 Bench runs once per chart, after its touching leaves merge, only for charts that change text a model reads or how dispatch loads context or splits batches, only for the jobs touched, 5 runs (B,C). For a text chart these 5 runs are also its 3a paired proof. Other plumbing keeps 3a's replays plus one thin real run (B,C).
  - S3 Dropped (A, from C's conflict with 1a and 3a and B's E4): the "skip when below 12%" rule. A chart reports "no change beyond the job's baseline range" when that is the result.
  - S4 Claude Code pinned for bench runs for the whole session: a bench-only PATH folder holding a `claude` script that sets DISABLE_UPDATES=1 and runs a copied binary; proof is the `version` on capture rows (B E5, C 2). Re-pin only when the pinned binary is refused, model or effort changes, or the operator chooses (B E3, C 2).
  - S5 Before side = most recent recorded runs of that job on the same model, effort and pinned version; the baseline stays the session reference (B).
  - S6 lean-walk-control's first leaf builds a walk slice and lean-astro-lane's first leaf its smallest dev-build-astro job, 5 runs each on the old code (A, B).
  - S7 Tally per bench run: count, output tokens, cache-read tokens, Claude Code's recorded cost figure (API-equivalent, includes subagents, B checked). Session cap set by the operator; at the cap the next bench run waits for the operator. Demand 55-70 runs (B,C).
  - S8 Each job runs on the model and effort the real walk uses for that step (B,C).

## Taken

Operator, 2026-12-03, verbatim:

1a | 2a | 3a | how much is this gonna cost? I don't want to be blowing my Claude subscription on endless testing of this? Make the tests small but meaningful.

Reasons as presented: 1a keeps the bench valid while walk control is rebuilt, and the walk-control chart's first leaf builds and measures a walk slice on the old code; 2a because three-run comparisons pick the worse setup 28-44% of the time; 3a free and available now, limit written into the baseline. Foreclosed: 1b multi-phase slices now; 2b three runs; 3b other machines.

Binding avoidance mechanisms: every bench run records model, effort, Claude Code version and commit, and the before side is rerun when one changes; every result shows its range and run count; the stop census is the chart's first leaf and saves only codes, times and counts.

Pending: the operator's "small but meaningful" and cost limit go into one proposed final shape, checked by B and C (slots/bench-final-check-brief.md) before it is recorded here.

Operator, 2026-12-03, round 2 (bench limit), verbatim:

1a |

Reason as presented: 70 runs is the top of the 55-70 estimate, so every chart that changes what a model reads gets its numbers. Foreclosed: 1b 40 runs.

Final shape, recorded after the operator's two answers and four peer checks (slots/bench-final-check-*.md); binding for every leaf that runs the bench:

- S1 Jobs: (a) page brief as one single skill step; (b) SEO plan on `seo-planning-national`; (c) a 3-page parallel job, one page per agent, started from a committed prep input holding deliverable files only (manifest, batch assignments, brief; never hook state) (B G1), proven by one trial dispatch before the 5 baseline runs (B G2), remade with its before side rerun when a chart changes the prep shape (B G3). Side-by-side proof: each agent's first assistant row is earlier than every other agent's last (all three run at once, C 1), with fan-out = summed agent time / wall time recorded. The baseline states that (c) measures dispatch, context load and side-by-side time, not prep-side splitting or context growth inside one agent (C 2).
- S2 Bench runs once per chart, after its touching leaves merge, only for charts that change text a model reads or how dispatch loads context or splits batches, 5 runs per touched job; for a text chart these runs are its 3a paired proof. Other plumbing keeps 3a's replays plus one thin real run.
- S2a Which jobs a chart touches is the chart's own recorded choice (A, resolving bench-final-check-3-B S7 against bench-final-check-4-C): the chart's plan names each job its change reaches and why (injected context, scripts run, hooks fired, files read), the reviewing seat reads it; a change to a mechanism every job shares picks the jobs that exercise it (C). No file-closure script: C showed Read and Skill paths miss injected context, scripts and hooks, and a full closure is new machinery.
- S3 No skip rule; a result inside the job's baseline range is reported as "no change beyond the baseline range".
- S4 Claude Code pinned for the session (bench-only PATH folder, `claude` script setting DISABLE_UPDATES=1, copied binary; proof: `version` on capture rows); re-pin only when refused, model or effort changes, or the operator chooses.
- S5 Before side = most recent recorded runs of that job on the same model, effort and pinned version; the baseline stays the session reference.
- S6 lean-walk-control's first leaf builds a walk slice and lean-astro-lane's first leaf its smallest dev-build-astro job, 5 runs each on the old code.
- S7 1 bench run = 1 trial of 1 job (C 3). Tally per run: output, cache-read and cache-creation tokens, Claude Code's recorded cost figure summed over every top-level session and resume in the trial (C 3). Session cap 70 runs (operator); at 70 the next run waits for the operator. B's count after S6: 66-96 runs, so the cap may stop late charts for an operator OK (told to the operator 2026-12-03).
- S8 Each job runs on the model and effort the real walk uses for that step.

Correction, operator 2026-12-03 (round 3 reply), verbatim:

it's okay to run a bit more, you don't need me for that. I already approve

Reading (A's, operator may correct): the stop at 70 no longer waits for the operator. The tally keeps counting and every chart report shows the running total against 70. A's reading of "a bit more": runs continue past 70 up to 100, just above B's 66-96 estimate; past 100 the next run waits for the operator. Replaces S7's "at 70 the next run waits for the operator".

## Charting proofs

- P1 pin through run-check (free). Command: `akrogon run-check --name pin-probe --holder <chart>/direct -- env "PATH=$HOME/.local/state/omarchy/agent-accounts/bin:<scratch>/bin:$PATH" sh -c 'command -v claude; claude --version'`, where `<scratch>/bin/claude` sets DISABLE_UPDATES=1, prints a marker and execs a `cp --reflink=auto` copy of `/usr/lib/claude-code/claude`. Identity: the default logged-in Claude account (`omarchy-agent-account-home claude` prints empty, same as a normal launch). Version 2.1.334, akrogon dbd2bc02, 2026-12-03. Result: `command -v` resolves the account dispatcher; the dispatcher runs the bench wrapper (marker printed) and the copy reports 2.1.334; exit 0; log direct/check-pin-probe-1796329563677-3225432.log. Cleanup: scratch copy and wrapper removed, checked absent. Limits: no model call, so it does not show the version field inside a session transcript; the copy equals the installed version, so it does not show a different pinned version surviving an update.
- P2 paid launches through run-check with the capture scripts (recorded). 65 run-check captures on this machine, 2026-11-24..29 (`~/.claude/projects/-tmp-akr-run-run-*`), launched by `.claude/hooks/tests/fixtures/*/scripts/capture-*.ts` through `.claude/workflow/scripts/lib/session-trace.ts` `launchSkillSession` (spawns `claude -p` by name from PATH, supports `--max-budget-usd`), default account, Claude Code 2.1.331/2.1.332; recorded totalCostUSD on each main session. Limits: older version; one skill per session; none dispatches several slot skills from one parent message.
- P3 several slot skills side by side from one parent session (recorded real runs). Real consumer sessions on this machine, 2026-11-09..12-01: peak 21 subagents at once, effective fan-out 2.2-2.5x, 5 parallel `meta-batch-slot-*` Skill calls within 3 seconds (map-C.md client-run baseline, C). Limits: real walks, not the bench prompt; Claude Code versions of that period.
