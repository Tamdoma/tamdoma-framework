# Brief: opening map, chart directions-duplicate-site

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The door turns operator notes into work orders ("leaves") that other agents implement later. Before any question is settled, A and you each draw a map of this chart on your own. A does not see your map until both are finished, and you do not see A's.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `46f03ccc3a`).

## Task

Write your own territory map for this chart. Working statement: the homepage-directions check accepts a directions file that holds two rows for one site, and the writer rule says exactly one row per site. The chart decides what happens to that gap.

Words: a "network" is a set of satellite sites built for one client. The "directions file" is `00-network/homepage-directions.json`, an array with one row per site (`site_id`, `direction`, `kinds`, `arrangements`, `lockup`, `pinning`) that a model writes in the network-plan step of `design-satellite-homepage`. The "directions check" is `validateHomepageDirections` in `check-homepage-directions.ts`.

The map holds, grounded in code and files you inspected:

1. The defect. Reproduce it with a pure-function call that writes nothing in the checkout, and say exactly what the function returns for two rows on one site. Say which of its other checks a duplicate row bends: the lockup and pinning spread counts, the per-site idea and arrangement maps (which row wins), the duplicate-direction check, the returned list.
2. Every caller and reader. Who calls `validateHomepageDirections` or the script's CLI (gates, `design-prep.ts`, `check-design-instructions.ts`, chain scripts, tests, fixtures), and who reads `homepage-directions.json` or the returned list afterwards. For each reader say what it does with two rows for one site: first wins, last wins, both used, crash, or refusal. Say whether any caller rejects duplicate ids before the validator runs.
3. The harm in a real run. Say what a network ends up with if a duplicate row passes today, end to end, and whether a later step catches it anyway. Say whether any real or fixture directions file has ever held a duplicate row (search the fixtures, recordings and any transcripts or logs you can find). Say how likely a model is to write one, and from what you judge that.
4. The writer side. What the network-plan instruction and any schema or handoff tell the model about one row per site, and what the model sees when the check refuses (the violation text and the repair path).
5. Whether the rule earns its place. The session's direction (see signposts) is: a blocking check names the outcome it prevents and one valid variation it accepts, and a rule that does not earn its place is deleted with its check and its instruction text. Apply that to "exactly one entry per site" and to the coverage block as a whole (unknown site, missing site, duplicate site). Say what still catches the failure if the rule were dropped.
6. The shapes a fix could take, with what each could break or invite later, not only now. At least: refuse the duplicate in the coverage block; make duplicates unrepresentable by changing the file shape (for example an object keyed by `site_id`); let the consumer take one row and say which; delete the rule. Name others you find. Say which shape removes the whole class rather than this one case.
7. Sibling gaps of the same class in this validator and its neighbours: other places where a Set or Map built from model-written rows hides a repeat (for example `kinds` keys, the config's own `sites` list with a repeated `site_id`, other checkers under `design-satellite-homepage/scripts/` and `_shared/scripts/` that build id Sets the same way). List each with file and function and whether it is a real gap.
8. Every test, fixture, recording and gate that pins the validator's output or the file shape, and what each fix shape would turn red. Say whether any fix changes a model-facing input (instruction text, a violation message a repair worker reads) and whether that could make a recording stale. A changed model-facing input can require a paid re-record.
9. Networks already built or in flight. Say whether a stricter check could refuse a directions file that passed before, and where such files live.
10. The material forks, the questions a practitioner would ask, and the pitfalls over the lifetime of the change.
11. The split you would propose, and whether the working statement is the right change at all. Name a simpler change if you find one. Say plainly if the gap is too small to be worth a change.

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

- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/INTAKE.md`. The report under `## Source: Tamdoma/tamdoma-framework#596` is unverified.
- Session signposts (the operator's priorities and limits): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/forks/signposts.md`, sections `## Taken` and `## Needs`. In short: remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded, and the leaf names what still catches the failure. Cheap paid tests are allowed with operator approval per call, inside a USD 15 cap for the whole session. This repo only. A network still being built must be able to receive fixes, and a live network stays as it is. A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.
- The check-retirement decision the signposts cite: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/check-retirement.md`, section `## Taken`.
- Earlier charts that look related by name and were not read for this chart yet. Their taken decisions may stand as locks. Each is a folder under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/` with a `CHART.md` whose `## Forks taken` section lists the settled answers: `satellite-homepage-design`, `design-homepage-variants`, `satellite-check-latitude`, `satellite-copy-variety`, `writer-checker-rule-source`. The code comments also name `directions-variety-axes` and `kind-arrangement-spread`, which may be leaves under `issues/closed/`. Say which decisions bind this chart and which this chart would have to change.
- Lessons: `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md`. Search it for `direction`, `duplicate`, `dedup`, `Set`, `collaps`. Lessons are observations, not rules.

## Live surfaces

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts`: `validateHomepageDirections` and the CLI `main`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-satellite-homepage/scripts/design-prep.ts` and `check-design-instructions.ts`: callers or readers.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md`: the writer's instruction, rule 1.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-satellite-homepage/SKILL.md` and `verification-gates.json`: where the check is wired as a gate.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts`, `design-prep.test.ts`, `design-instructions.test.ts`, `repair-regressions.test.ts`: the tests.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/check-site-design-network.test.ts`, `/home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/test/` (`homepage-chain-spine.test.ts`, `run-fixture-network.ts`, `chain-timeout.test.ts`, `fixture-network/README.md`): the chain and fixtures.
- `/home/ivan/Work/infra/tamdoma/framework/package.json`: the verify lanes and the scripts they name.

These are starting points. Other readers and writers may exist. Finding them is part of the task.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/slots/map-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/slots/map-B.md"
```
