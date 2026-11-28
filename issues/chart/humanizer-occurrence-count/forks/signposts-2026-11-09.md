# Signposts: framework-systemic-wins

Original for the 2026-11-09 door session (door t3k, manual mode, single slot). Copies in hook-state-writes, network-distinct-values, writer-checker-rule-source, in-flight-plan-upgrade, unnamed-verify-reds and batch-library-selection name this chart as the original's holder. Proposed answers carry over from the 2026-11-08 record in issues/chart/ended-child-launches/forks/signposts.md where a question maps (its 5a, 3a, 4a).

## Question

1. What counts as a win first?
   - 1a (recommended) Remove a whole class of repeat failures first, then run time, then tokens. Carries 5a of the last record.
   - 1b Run time and tokens first.
   - 1c Leaf-to-merge time first.
   - Steers: the ranking of every candidate in the map and which ones get charted.
2. How far may a win reach?
   - 2a (recommended) This repo only: skills, hooks, workflow, tests. Findings in akrogon or the chart door are recorded only.
   - 2b Also chart akrogon and door changes as their own charts, for example the wait for the merge turn.
   - Steers: whether merge-wait and door-cost findings become charts.
3. How large may one change be?
   - 3a (recommended) Replace a fragile part with a simpler one that does the same job, even when that rewrites a subsystem, as long as its existing proofs still pass.
   - 3b Only deletions and merging of duplicates. No redesign.
   - 3c Anything, behavior changes included.
   - Steers: whether redesign candidates are charted or only small cuts.
4. When a win removes a fragile part, may the guards that existed only for that part go with it (tests, checks, lessons)?
   - 4a (recommended) Yes. The guard goes with the part, and the leaf names what still catches the failure.
   - 4b Keep every existing guard.
   - Steers: the size of every leaf and the time the merge gate takes.
5. Spend on proofs while charting?
   - 5a (recommended) Free proofs only. A win that needs a paid re-record waits for a grant per chart. Carries 3a of the last record.
   - 5b A standing paid allowance with a stated dollar cap.
   - Steers: whether wins that touch model-facing inputs can be handed off this session.
6. Networks and sites already built on frozen plans and pinned renderers?
   - 6a (recommended) Fix forward. Existing networks keep working as they are. Carries 4a of the last record.
   - 6b A win must also migrate existing networks.
   - Steers: every satellite candidate.
7. How many wins get charted now?
   - 7a (recommended) Map everything, chart the top 3 by leverage to leaves, record the rest as a ranked list.
   - 7b Chart every win found.
   - 7c Map only. The operator picks afterwards.
   - Steers: session length and chart order.

## Findings

Partial answer, 2026-11-09 (operator words, door pane t3k), verbatim:

"1a | 2a | 3a | 4a | 5a - but you can spend money on tests if it's cheap | 7b | n1 what you recommend, I want to find those wins, do the tests | n2 yes, outside."

- Answered: 1a, 2a, 3a, 4a, 5a with the stated change (cheap paid tests allowed), 7b.
- Unanswered: 6 (networks already built). Asked again with the split round, before the first fork round.
- Conflict shown and asked with the split round: 2a keeps the session inside this repo, while "n2 yes, outside" grants authority outside it.
- Flaky list as intake: not answered. Folded into the split round as part of the verify-reds candidate.

Account: the session puts removing whole classes of repeat failures first, then run time, then tokens. It allows replacing a fragile part with a simpler one when existing proofs still pass, lets guards go with the part they guarded, allows cheap paid tests, and charts every win found. It gives up ranking speed or tokens ahead of failure classes.

Answered 2026-11-10 with the split round (issues/chart/framework-systemic-wins/forks/split.md): question 6 and the reach conflict. See Taken.

## Taken

Operator, 2026-11-09 (door pane t3k), verbatim: "1a | 2a | 3a | 4a | 5a - but you can spend money on tests if it's cheap | 7b | n1 what you recommend, I want to find those wins, do the tests | n2 yes, outside."

Operator, 2026-11-10 (door pane t3k), verbatim, answering the split round that asked question 6 and the reach conflict again: "1a, 2b, 3 - this repo only. Seed the issue into akrogon if needed"

- 1: 1a. Remove a whole class of repeat failures first, then run time, then tokens.
- 2: 2a, confirmed 2026-11-10 as "this repo only". A finding that needs a change in akrogon is filed there as a seed (seed-issue) and is never charted in this session.
- 3: 3a. A fragile part may be replaced by a simpler one when its existing proofs still pass.
- 4: 4a. A guard goes with the part it guarded, and the leaf names what still catches the failure.
- 5: 5a with the operator's change: cheap paid tests are allowed, inside N1.
- 6: answered 2026-11-10 by split option 2b. A network still being built must be able to receive fixes. A live network stays as it is.
- 7: 7b. Every win found is charted.

Chart order for the session: hook-state-writes (W1), network-distinct-values (W2), writer-checker-rule-source (W4), in-flight-plan-upgrade (W3), unnamed-verify-reds (W5), batch-library-selection (W6). Dropped: none. Recorded only: the "not yet wins" list in issues/chart/framework-systemic-wins/slots/map-A.md and the wait for the merge turn, which lives in akrogon.

Account: the session removes whole classes of repeat failures first, then cuts run time, then tokens. It stays in this repo, keeps live networks as they are, lets networks in flight receive fixes, allows cheap paid tests and charts every win found. It gives up charting akrogon changes and ranking speed or tokens ahead of failure classes.

Operator, 2026-11-10 (door pane t3k), verbatim, answering round 1 of writer-checker-rule-source (its forks/scope.md), question 4 option 4a: "1a | 2b | 3a | 4a |"

- Chart list change: three charts are added to the end of the session's order, one per report filed that day: humanizer-occurrence-count (Tamdoma/tamdoma-framework#595), directions-duplicate-site (#596), review-metadata-suffix (#597). The chart names are A's. Order after the change: hook-state-writes, network-distinct-values, writer-checker-rule-source, in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix. Needs rows for the three: none foreseen, each is a script fix with a free proof.

Operator, 2026-11-11 (door pane t3k), verbatim, with the answer to round 2 of writer-checker-rule-source (its forks/transport.md): "Something to think about. Do we even need that many scripts and checkers all over the place? They're just blocking everything all the time. I think we need to reduce the overall complexity of the framework because the new models are so good so that we don't constrain them too much by deterministic code that is pointless. What do you think?" Then, answering round 3 of that chart (its forks/check-reduction.md), question 1 option 1a: "1a | 2a | 3a | 4a | 5a"

- Direction for the rest of the session: a rule a chart touches must first earn its place under the operator's check-retirement decision of 2026-10-16 (issues/chart/agent-latitude/forks/check-retirement.md): a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.
- Chart list change: one chart is added to the end of the session's order, framework-check-review: the same question for the rest of the framework (other lanes, hooks, test gates, work repeated over unchanged bytes). The chart name is A's. Order after the change: hook-state-writes, network-distinct-values, writer-checker-rule-source, in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix, framework-check-review. Needs rows for it: none foreseen beyond N1. Every proposed removal of a check is the operator's decision in that chart's rounds.

Operator, 2026-11-11 (door pane t3k), verbatim, answering round 1 of in-flight-plan-upgrade (its forks/scope.md), question 3 option 3a: "1a | 2a | 3a |"

- Chart list change: one chart is added to the end of the session's order, topic-theme-fit (Tamdoma/tamdoma-framework#583: the planner picks each site's topics without the site's theme). The chart name is A's. Order after the change: hook-state-writes, network-distinct-values, writer-checker-rule-source, in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix, framework-check-review, topic-theme-fit. Needs rows for it: none foreseen beyond N1.

## Needs

- N1 supplied 2026-11-09: paid proof budget. Operator words: "n1 what you recommend, I want to find those wins, do the tests" and "you can spend money on tests if it's cheap". A's recommended cap, stated to the operator for change: USD 15 in total for this session's charting proofs, the recorded bound of one `record-homepage-chain.ts` run (docs/reference-index.md:10). Each paid call is named to the operator before it runs. Consumers: any leaf that changes a writer prompt, template or recording. Destination: the leaf's `grants` in readiness.yaml.
- N2 supplied 2026-11-09: "n2 yes, outside." Authority to chart changes outside this repo (akrogon at /home/ivan/Work/infra/akrogon, the chart door skill). Its use waits on the 2a conflict above. Correction 2026-11-10, operator words: "this repo only. Seed the issue into akrogon if needed". N2 now covers one use only: filing a seed in akrogon when a finding needs a change there.
- N1 use recorded 2026-11-11: writer-checker-rule-source. Operator words at its handoff review (its forks/paid-proof.md): "1a | 2a |". Two bounded recorder invocations, about USD 2.30 typical and about USD 4 at the ceiling, replacing that chart's earlier USD 3. Both calls were named to the operator in the review: `record-fixture-weave.ts --units site-1/chrome` (at most 3 sessions) and `--units site-2/water-heater-installers` (at most 4 sessions), each after the prerequisite leaf `weave-recorder-session-limit`. No paid call has run in this session so far.
- N3 late 2026-11-11: humanizer-occurrence-count. The operator's decision on the em-dash blocking rule (that chart's forks/rule-fate.md, questions 1 to 4) and, inside it, a yes or no to one paid capture: `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`, one `claude -p` session on Sonnet at medium effort, no dollar figure on record, a use of N1 if approved. Found after the signposts round, at that chart's fork. The chart is parked and nothing paid has run. Notice sent 2026-11-11T17:27:08Z: /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.8d999614-4ca4-44a5-ba7e-83eb8a2dfa2f.json. Consumer: the leaf that retires the rule, if the operator picks 1a with 3a. Destination: that fork's Taken and the leaf's `grants` in readiness.yaml.
- N4 late 2026-11-11: directions-duplicate-site. The operator's decision on what the homepage-directions check does with two rows for one site (that chart's forks/duplicate-row.md, question 1: 1a refuse, 1b later row wins, 1c leave), a change to what blocks. No paid call is involved. Found after the signposts round, at that chart's fork. The chart is parked. Notice sent 2026-11-11T17:47:20Z, exit 0: /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.3ad676e5-eb7a-40fe-b1a4-d2ac749f3873.json. Consumer: the one leaf of that chart. Destination: that fork's Taken.
- N5 late 2026-11-11: framework-check-review. The operator's decision on seven named check changes (that chart's forks/named-removals.md, questions 1 to 7, reply key `checks 1a 2a 3a 4a 5a 6a 7a`), each a change to what blocks, and, inside question 3, a yes or no to one paid capture: `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`, one `claude -p` session on Sonnet at medium effort, no dollar figure on record, a use of N1 if approved. It is the same capture as row N3, asked once: an answer to questions 2 to 4 there settles N3's questions, unless the operator picks 2d. Found after the signposts round, at that chart's fork. The chart is parked and nothing paid has run. Notice sent 2026-11-11T19:08:46Z, exit 0: /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.c33fd632-091d-41ab-bc04-46900ff601ba.json. Consumers: the leaves written for the approved names. Destination: that fork's Taken and each leaf's `grants` in readiness.yaml where a paid call is approved.
- N6 late 2026-11-11: topic-theme-fit. The operator's decision on three questions (that chart's forks/shortage-and-recording.md, reply key `topics 1a 2a 3a`). Questions 1 and 2 change what blocks: a pool build that halts when a site's own topic stock cannot fill its page counts, and a plan that halts when a network that is not live has no topic ownership record. Question 3 is a yes or no to one paid recording, a use of N1 if approved: `bun .claude/workflow/scripts/record-topic-ownership.ts --grant "<approval words>" --max-budget-usd 4`, a recorder the judgment leaf builds first, one direct `claude -p` session per invocation on claude-opus-5-5 at medium effort, at most 2 invocations, USD 4 stop each, USD 8 in total, on a three-theme test network with one themed web search. Found after the signposts round, at that chart's fork. The chart is parked and nothing paid has run. Notice sent 2026-11-11T20:00:08Z, exit 0: /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.54c7f03d-42bc-4d86-92a3-5ceb6363082e.json. Consumers: the three leaves of that chart. Destination: that fork's Taken and the judgment leaf's `grants` in readiness.yaml.
