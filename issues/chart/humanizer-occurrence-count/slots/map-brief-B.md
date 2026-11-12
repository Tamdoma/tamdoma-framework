# Brief: opening map, chart humanizer-occurrence-count

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The door turns operator notes into work orders ("leaves") that other agents implement later. Before any question is settled, A and you each draw a map of this chart on your own. A does not see your map until both are finished, and you do not see A's.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `8f33da9f14`).

## Task

Write your own territory map for this chart. Working statement: the humanizer validator's em-dash rule counts every em dash, so three em dashes in one paragraph break its cap of 2 per paragraph, or the rule is removed if it does not earn its place.

Words: the "humanizer validator" is a script library that reads a markdown file and reports writing patterns that look machine-written. A "rule adapter" is one YAML file under its `kit/rules/` that names the patterns and thresholds for one rule. The "contract" is the prose rule text under `humanizer-contract/`, which the adapters are meant to follow. A "match" is one entry the rule runner emits for a paragraph. A "blocking check" is a script whose failure stops a workflow step or a merge.

The map holds, grounded in code and files you inspected:

1. How counting works today, end to end: `runRules`, `runPatternRule`, `matchesForParagraph`, the paragraph splitter and the report. Reproduce the report's case (one paragraph of about 200 words with three `—`) and say what the report shows. Say what a single match stands for today: an occurrence, or a pattern that is present.
2. The same reading for every one of the nine rule adapters under `kit/rules/`. For each: its patterns, its thresholds, what its contract text says is counted, and whether today's count agrees with that text. Name each adapter that has the same fault, a different fault, or none. Say what case-folding and substring matching do to each (for example a banned word inside a longer word).
3. The contract's exceptions for the em dash (for example compound date ranges, quoted text, code) and whether the runner or the splitter honours each today.
4. Who runs the validator. Every caller of `run-validator.ts`, `runRules` and `validator-core.ts`: skills, hooks, subroutines, blueprints, package scripts, verify lanes. For each caller say whether it blocks anything, what it reads, and what it does with a failed report. Say plainly whether the validator runs on any copy a current workflow produces, or only in its own tests.
5. Who reads the contract. Every writer or reviewer instruction that states the em-dash rule or the other eight rules to a model, and whether that text and the adapter thresholds agree.
6. What a correct count would change. Run the corrected count (a free local probe, see Limits) over real copy the framework holds: committed fixtures, recorded writer output, example sites in the checkout. Say how many files would newly fail, on which rule, and whether those failures are true ones under the contract text.
7. Every test, fixture, verify script and recording that pins today's behaviour: `verify-validator-fixtures.ts`, `verify-rule-consistency.ts`, `collect-all.test.ts`, the fixtures under `kit/fixtures/`, and anything outside the library. Say what a corrected count turns red and why the existing known-fail em-dash fixture passes today.
8. The material forks: choices that change the outcome, with the options and what each could break or invite later, not only now.
9. The questions a practitioner would ask.
10. The pitfalls over the lifetime of the change. Two to answer directly: what stops the contract text and the counting code from disagreeing again, and what a stricter count does to copy that passed before (existing sites, recordings, networks still being built).
11. The split you would propose: which independently checkable outcomes exist, and which actually depend on another.
12. Whether the working statement is the right change at all. The session's direction is that a rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts. Say whether the em-dash rule, the other eight rules and the validator as a whole earn their place, with your evidence. Name a simpler change that removes the same fault if you find one, such as deleting the rule or the validator. Say what the change would let the framework delete and what still catches the failure each deleted part guarded.

This is your own position. Mark each claim with the file and function you read, or say that you did not check it.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run `bun run framework:verify` or any whole verify lane. Running one existing free test file or script is allowed when it writes nothing inside the checkout.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Context you receive

- Operator intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/humanizer-occurrence-count/INTAKE.md`. Its report is unverified intake written by an agent.
- Session signposts (the operator's priorities and limits): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/humanizer-occurrence-count/forks/signposts.md`, sections `## Taken` and `## Needs`. In short: remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded, and the leaf names what still catches the failure. Cheap paid tests are allowed with operator approval per call, inside a USD 15 cap for the whole session. This repo only: a finding that needs a change in akrogon is filed there as a report and never charted here. A network still being built must be able to receive fixes, and a live network stays as it is. A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.
- The operator's check-retirement decision of 2026-10-16: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/check-retirement.md`, section `## Taken`.
- Earlier charts that look related and were not read for this chart yet. Their taken decisions may stand as locks. Each is a folder under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/` with a `CHART.md` whose `## Forks taken` and `## Off route` sections list the settled answers: `writer-checker-rule-source` (where this fault was found, and its fork `forks/check-reduction.md`), `client-voice-writing`, `agent-latitude`. A closed leaf also looks related: `/home/ivan/Work/infra/tamdoma/framework/issues/closed/content-authoring/humanizer-exemptions/`. Other related charts and leaves may exist. Say which decisions bind this chart and which this chart would have to change.
- Lessons: `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md`. Search it for `humaniz`, `validator`, `contract`, `fixture`, `writer`. Lessons are observations, not rules.

## Live surfaces

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/rule-runner.ts`: `runRules`, `runPatternRule`, `matchesForParagraph`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/`: `paragraph-splitter.ts`, `markdown-body.ts`, `skip-marker.ts`, `rule-loader.ts`, `validator-core.ts`, `report-emitter.ts`, `types.ts`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/humanizer-validator/scripts/`: `run-validator.ts`, `verify-rule-consistency.ts`, `verify-validator-fixtures.ts`, `collect-all.test.ts`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/humanizer-validator/kit/rules/` (nine adapters) and `kit/fixtures/`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/humanizer-contract/`: `SKILL.md`, `INDEX.md`, `rules/*.md`, `exceptions.md`.
- `/home/ivan/Work/infra/tamdoma/framework/package.json`: the verify lanes and the scripts they name.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/tests/context-loading-coverage.md` and `.claude/hooks/tests/scratch-writer-isolation.test.ts` name the library. Many recorded transcripts under `.claude/hooks/tests/fixtures/` mention it too.

These are starting points. Other callers and readers may exist. Finding them is part of the task.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/humanizer-occurrence-count/slots/map-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/humanizer-occurrence-count/slots/map-B.md"
```
