# Design: step-bench

## Binding decisions, verbatim

### Signposts (issues/chart/framework-lean/forks/signposts.md, copy in issues/chart/lean-scoreboard/forks/signposts.md)

## Taken

Operator, 2026-12-03, verbatim:

1a | 2a | 3a | 4a - The deterministic code only goes where the deterministic code is actually useful and augments the probabilistic nature of agents. It shouldn't stop or frustrate the process. It should stop behavior that can objectively be recognized like classification, yes or no booleans, exists doesn't exist etc. Do you understand? | 5a | 6a | 7a | 8a | n2 - there is no speed goal, but the parallelization that works today I like, we can improve it if possible. | n4 yes, you can. Most of them are outdated on the PC, but they're updated on Github |

Reading of the 4a addition (A's, operator may correct): deterministic code stays or is added only where it decides something objectively checkable (a classification with a fixed answer set, a yes/no fact, a thing exists or not) and so supports the agent; deterministic code that judges quality, wording or style, or that stops a run on something a model must judge, goes. This applies to every chart, not only tests.

What the session prioritizes and gives up: it measures first and cuts the biggest sources of wrong stops and repair rounds before tokens; it may merge or delete whole workspaces, blueprints and other parts; it rebuilds walk control; it removes form checks by class; it writes a local deliverable record for the portal. It gives up keeping every existing part, per-check operator decisions for form checks, and new permanent tests per cut.

Correction, operator 2026-12-03 (eleventh message, verbatim in INTAKE.md): "I'd rather have fewer key e2e headless tests that are fast and cheap to prove something, than thousands of pointless tests. Deterministic code and tests where it's actually needed, like we discussed. BUt kept to minimum and for important things like linting, etc." Binding for 4a: the main proof is a small set of fast, cheap headless end-to-end tests; deterministic tests stay only where needed and objective (lint, types, schemas and similar), kept to a minimum. Replaces "one proof per behaviour at the cheapest layer".

### Bench fork (issues/chart/lean-scoreboard/forks/bench.md)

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

### False-stop fork (issues/chart/lean-scoreboard/forks/false-stop.md)

## Taken

Operator, 2026-12-03, verbatim:

1a - you need to decide those, but in generaly, I agree with the classification | 2a |

Reading: the four classes (protection, crash, form, mixed) stand; A decides the class of each block code at charting, recorded in this fork with its reason and source; no operator approval of the table. 2a: an agent reads about 30 sampled stops per top mixed code and records right or wrong with its reason; the operator sees the summary. Foreclosed: 1b judge on every stop, 1c counts only, 2b operator double-check.

Binding avoidance mechanisms: a code missing from the table is reported on its own "unlabelled" line; a protection code never counts as false; each sampled label keeps its reason and source stop; only codes and counts are saved.

Pending: A's class table below, checked by B and C with the bench cap correction (slots/round3-final-check-brief.md), before it is final.

Class table corrections after B and C's check (slots/round3-final-check-B.md, -C.md), adopted 2026-12-03; the table above plus these is the final table:

- spec-path is classed by its message, not one row (B H4, C 1): ".." traversal and protected-core refusals are protection; malformed-family and unregistered-category refusals are form. The "legacy:malformed-structured-path" row is the same live check seen in transcripts and is removed; transcript and ledger rows for one consumer are deduped by tool-use id (ledger `attempt`).
- Ledger code `orchestrator-work` is classed by the bracket code inside `diagnostic` (B H1, C 2): `user-phase-write` (2 real ledger rows) and `unconfirmed-termination` are protection; `orchestrator-write` stays mixed.
- log-route is classed by sub-code (B H2, C 3): `log-facts-unresolved` is form; `log-facts-context-missing`, `log-route-file-missing`, `log-route-unknown`, `log-route-skill-unknown` are mixed.
- undeclared-agent is mixed, read whole (B H3, C 4): it limits what a fork may start, not a path or format.
- Added: `ambiguous-running-skill` and `host-version-unreadable` crash; `deploy-account`, `partner-identity`, `unconfirmed-termination` protection; `extension-selection-invalid`, `effort-pin-missing`, `model-not-available`, `resume-dispatch`, `retired-dispatch` mixed (C 6). `personal-browser-forbidden` seen 2 in transcripts, 0 in ledgers (its hook bypasses the ledger) (C 5). Other codes on main stay on the unlabelled line until seen (B).
- Counts: 3 local consumer ledgers, 142 real rows (C 7). effort-failure removal commit 495a69e623 is dated 2026-11-23 (B).
- Retired list frozen at the baseline date: a code a later chart removes keeps its baseline class in the baseline census (B J1).
- Version split: each block and each dispatch gets the framework release in force at its time, read from the consumer's `framework: update to release <sha>` commits (or `.claude/installed-release` history at that time), never today's file; consumers with no marker fall in the oldest group (B J2 J3, C 3). Live-code rates compare inside one version group.
- The retired line (126 of 288 transcript stops) is reported as the stops consumers still hit because they run old releases: an input to lean-ship-deletions, never a lean cut target (B).
- Mixed codes for the 2a sampled read: fork-scratch, handoff-schema-invalid, orchestrator-write, the mixed log-route sub-codes; codes under 10 real rows are read whole.

Applies here: stops in bench runs are counted with stop-census's reader and the class table; the mixed-code read is stop-census's.

### Readers fork (issues/chart/lean-scoreboard/forks/readers.md)

Excluded: all of it (fix-loop reader, windows, ledger fixes) belongs to the chart's main step, the akrogon seeds and block-ledger-codes.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: each done-criterion is proven by the cheapest test at the real boundary (hook entry, script CLI, run-check launch); a model's choice (the mixed-code labels, which jobs a later chart touches) is recorded with its reason and read by the reviewing seat, never tested by expected value; scripts decide only what has one right answer (a code, a count, a timestamp order, a bound named by the operator).

## Leaf architecture

Owned surfaces: `.claude/scoreboard/` bench code; two flags in `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts` and `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (write recordings to a given directory instead of the fixture tree, which both delete and rewrite today; pass a per-session `maxBudgetUsd`) (C 11); the committed prep input for job (c), the results file and baseline record; the bench-only PATH folder and copied binary live outside the repo under the user's cache (Open for the plan: exact path), created by the bench and named in the results.

Pin: PATH = `$HOME/.local/state/omarchy/agent-accounts/bin` first, then the bench folder holding a `claude` script that sets `DISABLE_UPDATES=1`, appends a marker line to the file named by a bench environment variable (stdout carries `claude -p` JSON and `session-trace.ts` keeps stderr only on error, B L13, C 10) and execs the copied binary (`cp --reflink=auto /usr/lib/claude-code/claude`); `omarchy-agent-account-exec` takes the first non-dispatcher `claude` on PATH and keeps the default account (charting proof P1). Re-pin only when the pinned binary is refused, model or effort changes, or the operator chooses.

Launch: `akrogon run-check --name <job> -- env PATH=... bun <capture script> ...` (inside a leaf worktree run-check writes its log to the leaf's `implementation/` and ignores `--holder`, B L11), with `launchSkillSession`'s `maxBudgetUsd` as the per-session spending limit (Open for the plan: the value, sized from the recorded totalCostUSD of the existing captures, at least twice the largest). Open for the plan: keep the worktree clean across the trials of one run, since `createReplayConsumer` archives HEAD and refuses a dirty tree (`satellite-replay-consumer.ts`): for example buffer tally rows outside the repo and write them into `.claude/scoreboard/` after the last trial (C 11). Stops are counted from transcripts (B L12). Trials run one after another: minutes are measured, and trials sharing this machine and this account change each other's minutes.

Jobs: (a) Open for the plan: the capture-website path that runs the write-content step alone on the `unique-pages` inputs (the existing case chains prep, batch slot and test-verify; `--prep-only` exists for `ecommerce` only); (b) `capture-seo-planning.ts --case national`; (c) a parent session prompted to invoke three `meta-batch-slot-<n>` skills in one message, each with one batch handoff from the committed prep input (`.claude/workflow/orchestrator/parallel.md` "Round Dispatch Protocol"); `units_per_agent_per_round: 1` is applied when the input is made, never at run time. Each job runs on the model and effort the real walk uses for that step. `--prep-only` exists for `ecommerce` only (`capture-website.ts`), so job (a) needs its path settled in the plan.

Before side for a later chart = the most recent recorded runs of that job on the same model, effort and pinned version; which jobs a chart touches is that chart's recorded choice (bench S2a).

Dependencies: stop-census (reader), block-ledger-codes (ledger rows). The capture scripts and `session-trace.ts` this bench reuses are a constraint on lean-tests (recorded in the chart's Off route).

Exclusions: the walk slice (lean-walk-control's first leaf) and the dev-build-astro job (lean-astro-lane's first leaf); per-leaf bench runs (only charts run it, bench S2).
