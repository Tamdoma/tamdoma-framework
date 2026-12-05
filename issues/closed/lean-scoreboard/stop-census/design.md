# Design: stop-census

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

Applies here: 3a (this machine only; the census is the chart's first leaf; only codes, times and counts are saved). The rest of the bench fork binds step-bench; this leaf's script is the transcript and ledger reader step-bench reuses.

### False-stop fork (issues/chart/lean-scoreboard/forks/false-stop.md)

## Class table (A's decision under the operator's 1a, pending B and C check)

Sources: code facts from a Haiku Explore pass over `.claude/hooks` (A spot-checked removal commits); counts: real transcript refusal envelopes (288) and the two local consumer ledgers (138), 2026-12-03. Classes: protection (never false), crash (the hook failed; always false), form (a path, format, shape or declaration rule the agent could satisfy another way; counted false), mixed (sampled read under 2a decides), retired (the check is no longer on main; reported on its own line, never a cut target).

| Code (ledger rule) | Seen (transcripts / ledgers) | Class | Reason and source |
|---|---|---|---|
| spec-bash-write, -unresolved, -blocked | 126 / 0 | retired | Bash write enforcement removed 2026-10-07 (79465165dc) |
| effort-failure (verification-gate-failure) | 5 / 5 | retired | effort spawn block removed 2026-11-22 (495a69e623) |
| pending-log | 1 / 0 | retired | log-read gate removed 2026-10-16 (c9d2015484) |
| log-collision | 1 / 1 | retired | guard deleted 2026-12-02 (afb91113f6) |
| fork-scratch | 65 / 43 | mixed | a fork writing in the shared scratchpad outside its own folder (`validate-fork-scratch.ts`); harmless when nothing else is there, real when it overwrites another fork |
| spec-path | 0 / 37 | mixed | protected-core and `..` rules protect; malformed, typo and unregistered-category rules are form (`validate-spec-path.ts`) |
| legacy:malformed-structured-path | C's census 34 | form | the malformed-family message of spec-path (`validate-spec-path.ts` "Malformed structured path") |
| log-route | 34 / 6 | form | a skill log written at a path or with facts that do not match its dispatch (`validate-log-route.ts`) |
| handoff-schema-invalid | 25 / 19 | mixed | missing real inputs versus strict bookkeeping fields (C rebuttal 5; `handoff-schema.ts`) |
| handoff-invalid | 3 / 3 | mixed | no readable handoff; usually a real defect, sample decides |
| orchestrator-write (ledger: orchestrator-work) | 4 / 5 | mixed | main session hand-writing a skill's deliverable or log (`validate-orchestrator-work.ts`); sometimes a needed repair |
| user-phase-write (ledger: orchestrator-work) | 3 / - | protection | business-record writes outside info-gathering (`business-write-gate.ts`); N3 client-original write guards |
| owned-by-other (session-lease) | 5 / 5 | mixed | protects two orchestrators on one phase state; false when one session's own parallel slots collide (C: 5 in 3 seconds) |
| phase-sequence | 3 / 3 | mixed | phases out of order; can be a real skip or a missing skip record (`validate-phase-sequence.ts`) |
| checkpoint-ambiguous | 2 / 2 | mixed | handoff names neither phase nor scope while a gate is pending (`checkpoint-gate.ts`) |
| checkpoint-gate, checkpoint-stopped, checkpoint-resolution-blocked, user-phase-gate | 0 / 0 | protection | later phases or spawns before the operator's approval |
| progression-tuple | 1 / 1 | protection | hand-editing phase progression in `state.md` to skip gates |
| selection-writer (bash-lease) | 2 / 2 | protection | a fork setting mockup selection or checkpoint approval |
| business-read-undeclared (business-read-guard), file-read-scope-outside | 1 / 1 | protection | worker reading client sources outside its declared inputs (map-merged E2) |
| personal-browser-forbidden | 0 / 0 | protection | the operator's personal browser |
| browser-path-policy | 4 / 1 | form | browser work outside the blepsis path (`browser-path-policy.ts`); a tool-choice rule |
| undeclared-agent (agent-launch) | 2 / 2 | form | a fork using a tool it did not declare (`pretool-agent.ts`) |
| artifact-size | 0 / 0 | form | size rule (map-merged E2 cut candidate) |
| pretool-write-error (fail-closed), enforcement-error, pretool-skill-error, hook-input-invalid, agent-lookup-failed | 1 / 1 | crash | an exception inside the hook |

Mixed codes for the 2a sampled read, by real count: fork-scratch, spec-path, handoff-schema-invalid, orchestrator-write; the rest have under 10 real rows and are read whole.

Findings for the readers fork (from the same pass): the ledger records Write/Edit refusals under the hook name, so `orchestrator-write` (mixed) and `user-phase-write` (protection) both land as `orchestrator-work`; `spec-path` messages carry no `[tamdoma][BLOCK]` prefix, so transcript counts miss it (0 in transcripts, 37 in ledgers). 126 of 288 transcript stops (44%) come from a check removed in October: client repos run old framework versions, so the census must be split by the consumer's framework version.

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

### Readers fork (issues/chart/lean-scoreboard/forks/readers.md)

## Taken

Operator, 2026-12-03, verbatim, in order: "1 - elid, I don't understand | 2a, you don't have to refix what's already been actually fixed | 3a |"; after re-asking: "1 - what button? what do you mean by button?"; after the explanation (a terminal command such as `akrogon scoreboard`, living in akrogon, versus a separate script here): "1a".

- 1a: seed akrogon for one command that prints repair rounds, first-run and final verify red, and merge red for a window; until it lands, the fix-loop baseline record holds the exact commands. Reason: akrogon writes and owns these records (8a one implementation per job). Foreclosed: 1b a repo script now.
- 2a: last 30 days for repair rounds and merge red; from 2026-11-23 for verify red; all and non-satellite; a change counts only beyond the two-sample range; only problems still present on today's code are planned as work (A's reading of the operator's addition, above). Foreclosed: 2b.
- 3a: fix the ledger gaps in this chart, log lines only. Foreclosed: 3b.

Binding avoidance mechanisms: first-run and final verify red always shown together; every number shows its n and range.

Applies here: "Settled by evidence": the client-run reader lives in a code folder added to the release-drop list. Excluded: 1a fix-loop reader (akrogon seed), 3a ledger fixes (block-ledger-codes).

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: each done-criterion is proven by the cheapest test at the real boundary (hook entry, script CLI, run-check launch); a model's choice (the mixed-code labels, which jobs a later chart touches) is recorded with its reason and read by the reviewing seat, never tested by expected value; scripts decide only what has one right answer (a code, a count, a timestamp order, a bound named by the operator).

## Leaf architecture

Owned surfaces: new folder `.claude/scoreboard/` (script, its test, committed census and mixed-code read), inside the paths `tsconfig` and `biome lint .claude` already cover (B L10); `RELEASE_DROPS` in `.claude/skills/admin-factory-update/scripts/release-build.ts`.

Inputs read, never written: Claude Code transcript JSONL (fields `type`, `timestamp`, `sessionId`, `message.content[].tool_result` and `tool_use` with `name` and `input.skill`/`input.args`, `message.usage`, `version`, `cost-state`); block ledger rows (`ts, source, rule, code, skill, session, attempt, file, diagnostic, test_run`); consumer git history (`git log --grep='framework: update'`). A required field missing on a hook row is a loud failure naming the file, never a zero; non-hook rows go to their own line (B L8).

Open for the plan: the dedupe for ledger rows with `attempt: null` (`pretool-agent.ts`, some `index.ts` paths, `typed-entry.ts`), for example session + code + timestamp within a small window (C 5).

Open for the plan: resolve each consumer's git root from the transcript `cwd` (`git -C <cwd> rev-parse --show-toplevel`), since project folder names encode `/` and spaces alike; a `cwd` that no longer exists falls in the oldest group (C 9).

Interfaces other leaves rely on: step-bench reuses this script's transcript reading (minutes from first to last timestamp across main and subagent files, output, cache-read and cache-creation tokens summed once per message id, recorded cost summed over every top-level session and resume, stops by class) on bench captures. Open for the plan: the exact function boundary step-bench imports, written so step-bench adds no second reader.

Open for the plan: which repeat-dispatch key holds (B: same skill and same handoff path in one session; C: the same unit or handoff key); batch round from the batch handoff id `-r<round>-b<batch>` (`.claude/skills/_shared/scripts/batch-lane.ts`).

Exclusions: the fix-loop scoreboard (akrogon seed and issues/chart/lean-scoreboard/baseline/fix-loop.py); fresh runs (step-bench); ledger fixes (block-ledger-codes); a model judge on every stop (false-stop 1b, foreclosed).
