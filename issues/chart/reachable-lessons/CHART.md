# Chart: reachable-lessons

## Destination

Neither lesson the 2026-12-12 sort marked checkable is still reachable: a test file holding an orphaned `test.each` callback body fails a check the repo already runs (#1062), and the emdash upgrade recovery point no longer writes a deployment id under the name `active_worker_version`: the unread field and its deployments lookup are gone from `run-upgrade.ts`, and the existing bookmark and export proof still passes (#1063).

Route: lifecycle

## Forks taken

- [upgrade-serving-version](forks/upgrade-serving-version.md): H0, delete the unread field and its lookup
- [lint-orphan-rule](forks/lint-orphan-rule.md): `noUnusedExpressions` at error, whole scope, plus `.test.mjs` includes
- [split](forks/split.md): P1, two standalone issues, one leaf each

## Open forks


## Fog

## Off route

- Rewriting old upgrade records in the backup bucket: no reader, and a side effect the signposts stop before.
- A separate check for whole-row loss, duplicate describes or interleaved bodies (`learnings/LESSONS.md:4`): different mechanisms with no current instance. The lesson line stays for them.
- `.test.js` files in Biome's includes: they fail to parse (25 errors) and hold no `test.each`.

## Waiting steps

- none

## Done steps

- none

## Mode record

- mode 2026-12-13T07:41:08Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c7255f37-e8b4-4fd4-802d-a9eb6379b63e.jsonl: on full autopilot (operator words in INTAKE.md `## Source: operator door message 2026-12-13 (switch-on)`; signposts: A); handed the 9 open reports of the 2026-12-13T07:39:32Z pull: reachable-lessons (#1062 #1063), pr-blueprint-skills (#1042), #1011 (recorded for the operator, N7), and the waiting charts prime-indexer (#1013 #1053), consumer-tests (#1037), local-landing-services (#936), report-owner-sweep (#650); consultants B pi openai/gpt-6.3-astra high, door-created, started at the first exchange; after handoff run `akrogon next` (operator: "When you're done, start akrogon next")
- mode 2026-12-13T07:46:39Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c7255f37-e8b4-4fd4-802d-a9eb6379b63e.jsonl: handover 2026-12-13T07:46:39Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/reachable-lessons/door-reset.log: handed reachable-lessons (#1062 #1063, next, signposts boundary), pr-blueprint-skills (#1042), then the waiting charts prime-indexer (N1 N2 N6), consumer-tests (N3), local-landing-services (N4), report-owner-sweep (N4); #1011 recorded for the operator (N7); consultants B t66w fw-slot-b-t4vv (pi openai/gpt-6.3-astra high), door-created, every turn collected, restart on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/reachable-lessons/forks/signposts.md; instructions operator, this door 2026-12-13, scope the whole handed list, verbatim in reachable-lessons/INTAKE.md `## Source: operator door message 2026-12-13 (switch-on)`: "9 new issues pulled. Get them, consolidate them, and chart them out. Slot b consultant: pi gpt 6.3 astra high effort." "Full autopilot mode." "When you're done, start akrogon next"; operator, earlier door 2026-12-12, scope every chart: "For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view."; operator, earlier door 2026-12-10, scope every chart: "what's the problem? Why is my CPU burning?" (A's reading: run no full test suite while charting); operator, earlier door, scope all closes: "the resolved issues should always close, and never be deleted on Github."; operator, earlier door, scope every chart: "you don't have to refix what's already been actually fixed"; A's notes: the map evidence so far is in reachable-lessons/slots/merged/signposts-research.md (Biome noUnusedExpressions probe: catches the orphan, zero repo hits; run-upgrade.ts:732-754 vs deployed-commit.ts servingVersionId; B's refusal-after-freeze sequence; #1042 literal-blepsis approval check and the no-PR-copy boundary); after each handoff run `akrogon next`; the watcher w-framework t1xw is not named this session, so do not nudge it
- mode 2026-12-13T07:47:32Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/773009ba-7dc3-4476-947e-05d3e7667d18.jsonl: continue full autopilot (handover 2026-12-13T07:46:39Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-13 (switch-on)`
- consultant: B pi openai/gpt-6.3-astra high, door-created; restarted fresh for leaf-review-1 (t66w to t66y)
- signposts: A, original in issues/chart/reachable-lessons/forks/signposts.md
- route: lifecycle
- handed off: lint-orphan-expressions/lint-orphan-expressions (#1062), upgrade-recovery-version/upgrade-recovery-version (#1063), 2026-12-13
- closed: none
- recorded only: none
- usage: chart reachable-lessons - operator wait 25.9 min, operator turns 2; A=102097 (subagents 0), B=26107 (subagents unmeasured) output

## Left open

- none

Handed off 2026-12-13
