# Brief: opening map, chart unnamed-verify-reds

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The door turns operator notes into work orders ("leaves") that other agents implement later. Before any question is settled, A and you each draw a map of this chart on your own. A does not see your map until both are finished, and you do not see A's.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `df3d5a85a9`).

## Task

Write your own territory map for this chart. Working statement: every red verify run names the script and test that failed, and the named flaky tests are fixed at their wait. A "red verify run" is a run of `bun run framework:verify` that exits non-zero. A "flaky test" is one that went red and then green on the same tree, as `akrogon flaky` lists it.

The map holds, grounded in code and logs you inspected:

1. Where a failed test's name comes from today. Follow it end to end: what `bun run framework:verify` prints when something fails (the runner, the fan-out below it, each kind of stage), what the log holds, and how `akrogon flaky` and `akrogon verify` turn a log into names. Say exactly why a red run ends up as `(no test name)`, `(unnamed)` or `(log gone)`.
2. The unnamed entries of the current flaky list (in the intake): 12 `(no test name)`, 2 `(unnamed)`, 35 `(log gone)`. For each kind, find the real runs in `issues/verify-runs.jsonl`, open their logs and say what actually failed (script, test or assertion, error text). Say which of them are one repeating failure.
3. Which side owns each cause: this repo (the verify runner, the test scripts, their output) or akrogon (the parser, log keeping). The operator's limit is this repo only: a cause in akrogon is filed there as a report and is not designed in this chart. Say what this repo's part is once the akrogon part is set aside, and whether this repo can deliver the working statement alone.
4. Every other reader of failed-test names besides the flaky list (for example the merge gate's comparison of a red head against a red base), and what an unnamed failure does to each.
5. The named entries of the flaky list. For each, or each group that shares a cause: where the test lives, what it waits on, whether a fix already landed on main after it was last seen, and whether it is still open. Earlier fix work exists: closed leaves `flaky-tests/flaky-test-fixes`, `verify-revisit/fixture-flakes`, `variant-parity-settle/scenario-settle-read`, `capture-settle-order/capture-settle-trace` and `anchor-scroll-settle` under `issues/closed/`.
6. Why the list keeps refilling. Two fix leaves already ran. Name the loop: what adds flaky tests, what removes them, and where one change would stop a whole class instead of one test.
7. The material forks: choices that change the outcome, with the options and what each could break or invite later, not only now.
8. The questions a practitioner would ask.
9. The pitfalls over the lifetime of the change. One to answer directly: how a leaf proves a flaky test is fixed when the failure does not reproduce on demand.
10. The split you would propose: which independently checkable outcomes exist, and which actually depend on another.
11. Whether the working statement is the right change at all. Name a simpler change that removes the same class of failure if you find one. Say what the change would let the framework delete and what still catches the failure each deleted part guarded.

This is your own position. Mark each claim with the file and function, or the log path and line, you read, or say that you did not check it.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run `bun run framework:verify` or any whole verify lane. Running one existing free test file or script is allowed when it writes nothing inside the checkout.
- `akrogon flaky` and `akrogon status` are read-only and allowed.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Context you receive

- Operator intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/INTAKE.md`. Its `## Source: akrogon flaky 2026-11-11T14:57Z` is the flaky list the operator confirmed as this chart's intake. Its `## Agent findings` came partly from a fact agent and are not rechecked.
- Session signposts (the operator's priorities and limits): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/forks/signposts.md`, sections `## Taken` and `## Needs`. In short: remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded, and the leaf names what still catches the failure. Cheap paid tests are allowed with operator approval per call. This repo only: a finding that needs a change in akrogon is filed there as a report and never charted here. A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.
- Earlier decisions the session map recorded as standing: full verify at every merge with no test selector. Flaky tests are fixed or folded, never rerun or quarantined. Wave scheduling of core measured below the bar.
- Earlier charts that look related by name. Their taken decisions may stand as locks. Each is a folder under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/` with a `CHART.md` whose `## Forks taken` section lists the settled answers: `verify-gate`, `verify-speed`, `test-cost`, `suite-reshape`, `merge-speed`, `verify-revisit`, `verify-core-waves`, `merge-verify-time`, `verify-time-tradeoffs`, `suite-test-isolation`, `parity-settle-wait`, `merge-green-rate`, `merge-gate`, `local-verify-parsers`, `hooks-test-isolation`, `bun-test-isolation`. Say which decisions bind this chart and which this chart would have to change.
- Lessons: `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md`. Search it for `flak`, `rerun`, `isolate`, `settle`, `timeout`. Lessons are observations, not rules.
- The merge owner's reading duty: `/home/ivan/Work/infra/tamdoma/framework/.claude/guides/testing.md`.

## Live surfaces

- `/home/ivan/Work/infra/tamdoma/framework/package.json`: `framework:verify`, `framework:verify:cheap`, `framework:verify:core`, the `framework:verify:rest-*` lanes and the scripts they name.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/scripts/run-verify-stages.ts` and `run-with-root-state-guard.ts`: the verify runner and its guard.
- `/home/ivan/Work/infra/tamdoma/framework/issues/verify-runs.jsonl`: one record per verify run with each command's exit code and log path.
- Verify logs: the `log` path in each record. A closed leaf's log moved with the leaf to `issues/closed/<owner>/` and may sit inside that folder's `evidence.tar.zst`.
- `/home/ivan/Work/infra/akrogon/src/flaky.ts`, `verify.ts` and `evidence.ts`: how akrogon reads logs and names failures. Read-only. The installed release is the same source.
- `/home/ivan/Work/infra/tamdoma/framework/issues/config.yaml`: the checks akrogon runs for this repo.

These are starting points. Other printers and readers of failure names may exist. Finding them is part of the task.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/slots/map-B.md`. Plain words, short lines, a file and function or a log path for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/slots/map-B.md"
```
