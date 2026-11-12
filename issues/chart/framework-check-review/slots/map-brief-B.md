# Brief: opening map, chart framework-check-review

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The door turns operator notes into work orders ("leaves") that other agents implement later. Before any question is settled, A and you each draw a map of this chart on your own. A does not see your map until both are finished, and you do not see A's.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `a0348c225e`).

## Task

Write your own territory map for this chart. Working statement: the operator asked whether the framework needs so many scripts and checkers, because they "are just blocking everything all the time", and wants less deterministic code between a capable model and its output. An earlier chart of this session (`writer-checker-rule-source`) asked that for the satellite content checker and its 53 finding codes. This chart asks it for the rest of the framework: the other lanes, the hooks, the test gates, and work that is repeated over unchanged bytes. The chart decides which blocking checks and gates are proposed to the operator for removal or demotion, by name, and how that work is split.

Words: a "blocking check" is any code that can refuse a tool call, a skill start, a phase close, a merge or a deploy. A "lane" is one production line of skills (website, landing, pitch, design, build, satellite network, SEO audit, deploy). A "gate" is a check that runs at a phase or merge boundary. The "keep test" is the operator's decision of 2026-10-16: a blocking check names the outcome it prevents and one valid variation it accepts, the outcomes are keep, demote to a note at one live review step, or retire, the operator decides every change to what blocks, and protection checks (identity, target, approval, secrets, destructive or public effects) are never retired for being quiet.

The map holds, grounded in code and files you inspected:

1. The census. Every surface that can block, outside the satellite content checker's `ITEM_KIND` codes: the hook rules and validators under `.claude/hooks/` (PreToolUse, PostToolUse, user-prompt), the admission and completion checks in the skill lane, the verification gates, the per-lane check scripts a phase must pass, `contracts-verify` and its coverage finding kinds, the scan scripts, and the verify lanes in `package.json` that akrogon's `checks` and `merge_checks` run. Give counts, and for each group the file and function that blocks and what it refuses. Group by what the check guards, not by folder.
2. The record. For each group, what recorded evidence exists that it caught a real defect, and that it refused valid work. Read the block ledger that `.claude/hooks/infrastructure/block-ledger.ts` writes (find its path, count lines per rule id and code, leave out lines carrying the test-run marker), `issues/verify-runs.jsonl`, `issues/red-records.jsonl`, `issues/log.jsonl`, `issues/timings.jsonl`, `akrogon flaky`, the lessons in `learnings/LESSONS.md` that say a check blocked without a defect, and closed reports where a checker was wrong about honest output. Say where no record exists.
3. The keep test applied. For each group say which checks guard something a model cannot see or settle by judgment and that breaks something outside the output when wrong (a file shape the next script needs, a sourced fact, an identity, a target, a secret, a paid or public effect), and which only enforce wording, counts, order, format or a process step. Name each concrete candidate for retire or demote: the check, the outcome it prevents, a valid piece of work it refuses, and what still catches the defect once it is gone. Say plainly where a group must stay.
4. Work repeated over unchanged bytes. Checks, scans, hashes and test runs that run again over inputs that did not change: a check repeated in a later phase, two scripts holding one rule, a gate that reruns a whole suite for a one-file change, a scan every phase start repeats. Give the measured time where a record exists (`issues/timings.jsonl`, `.claude/hooks/selftest-timings.json`, admission timing records) and say "unmeasured" otherwise.
5. The candidates earlier charts of this session recorded for this chart. Give a disposition for each (propose, keep, already covered by an open leaf, too small): `issues/chart/review-metadata-suffix/CHART.md` section `## Off route` (the quickref line "`check-review-edit.ts check` proves it", the `metadata_delimiter` count beside `check-writing-pages.ts` `structureIssues`, the sibling promises G5, G7, G9, G10, G12 in `slots/map-merged.md`), `issues/chart/unnamed-verify-reds/CHART.md` `## Off route` with `forks/repairs.md` `## Taken`, `issues/chart/writer-checker-rule-source/CHART.md` `## Off route` and `forks/check-reduction.md` `## Taken` ("Recorded for framework-check-review"), `issues/chart/humanizer-occurrence-count/CHART.md` `## Off route` with `forks/rule-fate.md` `## Findings` (the other eight humanizer rules and the validator as a whole, still waiting on the operator there), and `issues/chart/directions-duplicate-site/CHART.md` `## Off route` (the config-side repeat and three shared-script repeat gaps).
6. Earlier decisions that bind. Many earlier charts worked this theme. Each is a folder under `issues/chart/` with a `CHART.md` whose `## Forks taken` lists settled answers: `agent-latitude` (check retirement, admission, pilot, file shapes), `satellite-check-latitude`, `check-accuracy`, `checker-false-reports`, `check-speedups`, `verifier-boundaries`, `website-checkers`, `hook-budget`, `hook-state-writes`, `test-cost`, `suite-reshape`, `verify-speed`, `merge-verify-time`, `verify-time-tradeoffs`, `mockup-lane-false-stops`, `completion-evidence-gate`, `split-phase-gates`, `halt-prose-match`, `framework-systemic-wins` (its `slots/map-A.md` holds a "not yet wins" list). Say which decisions stand as locks, which were delivered (leaf folders under `issues/closed/`) and which decided things never landed: the block ledger, the quarterly listing of quiet checks, the `pending-log-read` removal, output directories after admission, the lesson sweep. Name every open leaf under `issues/open/` that already owns a candidate.
7. The test gates. What a leaf must pass to merge (`issues/config.yaml`, `akrogon config`, the `framework:verify` and `framework:verify:cheap` scripts), how many test files and cases that is, how long it takes on record, and which tests exist only to pin wording, order, a count or a copied list. Apply the standing rule: a test exists only as the proof of a done-criterion or the red-first reproduction of a proven bug.
8. Sites already built or in flight. Say which checks a running project depends on through frozen plans, pinned renderers or stored state, and what removing a check does to a project in the middle of a run. The session's rule: a network still being built must be able to receive fixes, and a live one stays as it is.
9. The shapes the work could take, with what each could break or invite later, not only now. At least: retire named checks one leaf at a time; remove a whole blocking mechanism (a rule family, a gate type, a scan) with one leaf; move a family from blocking to one review note; cut repeated runs without changing what blocks; record only and change nothing. Say which shape removes a whole class of repeat failures and which only one case.
10. The material forks, the questions a practitioner would ask, and the pitfalls over the lifetime of the change. One known pitfall: a removed script refusal that comes back as a mandatory instruction turns into a paid model repair for the same preference.
11. The split you would propose: which destinations, in which order, ranked by the session's priorities (a whole class of repeat failures first, then run time, then tokens), and which candidates need the operator's decision by name before any leaf is written. Say whether one chart is the right container, and name a simpler plan if you find one. Say plainly if the record does not support removing much.

This is your own position. Mark each claim with the file and function you read, or say that you did not check it.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run `bun run framework:verify`, `bun run framework:verify:cheap` or any whole verify lane. Running one existing free test file or script is allowed when it writes nothing inside the checkout.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.
- The territory is large. Depth on the groups that block most often or cost the most time beats an even pass over everything. Say what you did not reach.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Context you receive

- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/INTAKE.md`. The operator's words are under `## Source: operator 2026-11-11 check question`.
- Session signposts (the operator's priorities and limits): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/forks/signposts.md`, sections `## Taken` and `## Needs`. In short: remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded, and the leaf names what still catches the failure. Cheap paid tests are allowed with operator approval per call, inside a USD 15 cap for the whole session. This repo only: a finding that needs a change in akrogon is recorded, never charted. A site still being built must be able to receive fixes, and a live one stays as it is. Every win found is charted. A rule a chart touches must first earn its place, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.
- The check-retirement decision: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/check-retirement.md`, section `## Taken`.
- The same question already answered for the satellite content checker: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/forks/check-reduction.md`, sections `## Findings` and `## Taken`. Its codes are out of scope here.
- Lessons: `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md`. Lessons are observations, not rules.
- Area indexes: `/home/ivan/Work/infra/tamdoma/framework/docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`, `.claude/skills/AREA.md`.

## Live surfaces

- `/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/`: `index.ts`, `pretool/`, `posttool/`, `userprompt/`, `validation/`, `infrastructure/enforcement/` (`engine.ts` and `rules/`), `infrastructure/block-ledger.ts`, `infrastructure/gates.ts`, `infrastructure/verification-gates.ts`, `infrastructure/verify-deliverables.ts`, `infrastructure/phase-contracts-coverage.ts`, `infrastructure/admission-timing.ts`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/workflow/scripts/`: `contracts-verify.ts`, `advance-phase.ts` and the gate scripts they call.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/*/scripts/` and `/home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/`: the per-lane check scripts and the blueprints that name them as gates.
- `/home/ivan/Work/infra/tamdoma/framework/package.json` and `/home/ivan/Work/infra/tamdoma/framework/issues/config.yaml`: the verify lanes and what a merge runs.
- `/home/ivan/Work/infra/tamdoma/framework/issues/verify-runs.jsonl`, `red-records.jsonl`, `log.jsonl`, `timings.jsonl`, `merge-attempts.jsonl`: the recorded runs.

These are starting points. Other blockers may exist. Finding them is part of the task.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/slots/map-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/slots/map-B.md"
```
