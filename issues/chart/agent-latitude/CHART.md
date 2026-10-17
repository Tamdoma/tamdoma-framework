# Chart: agent-latitude

## Destination
Work passes between the orchestrator and skills with only the goal and the exact values a skill needs, and results are judged at the end. A shared file a program reads is checked by that reader when it uses it, against one shape its writer publishes, and "expected items, found none" fails. Every blocking check names the defect it prevents and has a review and retirement path the operator decides. Blocked runs, repair rounds and escaped defects are measured before and after, first on one pilot workflow.

Route: lifecycle (debate no), operator 2026-10-16 handoff review "1a"

## Forks taken
- [Pilot](forks/pilot.md): repair rounds without a real defect first, with escaped defects as the guard; the satellite content segment (network-plan to content-verify) on frozen inputs; paired old-rules and new-rules runs with a run ledger, run count approved after one measured run; a separate reviewer labels each round's cause (operator 2026-10-16, "1a | 2a | 3a | 4a")
- [File shapes](forks/file-shapes.md): the writer's skill owns one loader per machine-read file and readers load through it, replacing reads declarations and pairing; agent-only prose gets no shape rules; a loader stop is an ordinary step failure with no automatic recovery; the pilot switches sitemap, persona, link plan and dilutors; closed schemas stay (operator 2026-10-16, "1a | 2a | 3a |", follow-up "1a")
- [Admission](forks/admission.md): before work, only the skill, route, handoff parse and the receiving procedure's own declared inputs, plus the kept identity, target, approval and state checks; outside files are checked by their reader before the first write; the rule set is the git revision; an agent-written machine file gets a completion-run gate using the reader's parser; one failure path, the failed dispatch record, with the `pending-halt` gate removed; no repair-round cap (operator 2026-10-16, "1a | 2a | 3a | 4a")
- [Check retirement](forks/check-retirement.md): hook blocks and contracts-verify findings each append one line to a ledger shared by all worktrees; each check states its defect where it lives, judged by the reviewer with no presence check; a separate reviewer judges causes at review; the operator decides every change, reviews starting on a valid-work block, a replaced or removed path, or a quarterly quiet listing; protection checks never retired for quiet; the lesson rule changes in akrogon and one sweep follows; `pending-log-read` goes after full outcome delivery; output directories after admission (operator 2026-10-16, "1a | 2a | 3a |")

## Open forks
None.

## Fog
None.

## Off route
Operator 2026-10-16 handoff review "3a":
- Fewer boundaries, persistence part (former Fog X4): merging steps so fewer files cross between them is not needed for the destination; the validation part is settled by file shapes 1.5-1.6 and admission 1a. Returns as new intake if the pilot ledger shows file handoffs still causing form-only rounds.
- Feedback speed (former Fog X5): environment reds, red on base and verify minutes are owned by the handed-off charts [verify-speed](../verify-speed/CHART.md), [leaf-speed](../leaf-speed/CHART.md), [merge-gate](../merge-gate/CHART.md), [merge-flow](../merge-flow/CHART.md) and [test-cost](../test-cost/CHART.md) (2026-10-08 to 2026-10-13); a gap they leave is new intake. The pilot does not target wall minutes ([pilot](forks/pilot.md) Taken 1a).

## Pending steps
- Lesson sweep ([check retirement](forks/check-retirement.md) Taken 3.2): after [Tamdoma/akrogon#95](https://github.com/Tamdoma/akrogon/issues/95) lands and the installed akrogon carries the new Retire clause, the operator runs `learn-issues` once on the framework's registered root (operator-invoked, edits left uncommitted) and approves the diff. Owner: operator. Waits on: akrogon#95, not a framework leaf. Done when: every active `learnings/LESSONS.md` line whose cited mechanism no longer exists is removed and its history file carries `Applied <date> by removal <commit>: <what is gone>`.
- Check reviews ([check retirement](forks/check-retirement.md) Taken 1.4, 1.5 and 2): after block-ledger merges, a review starts on a confirmed block on valid work, a replaced boundary, a removed guarded path, or a quarterly listing of checks with no ledger line for a quarter; a separate reviewer reads the ledger, git and leaf outcomes, and the operator decides keep, demote or retire. If two reviews pass without anyone reading the ledger, the operator removes the append. Owner: operator, who asks for each listing or review. Waits on: block-ledger, not more leaf work. Done when: never; this is a standing duty, and each review records its decision in a seed or chart.
- Before widening the new rules ([pilot](forks/pilot.md) Taken 3a): after new-rules-pilot merges and before any second workflow moves to the new rules, the operator compares leaf repair rounds in `issues/log.jsonl` before and after the merge (they must not rise) and observes ordinary uses of the pilot segment. Owner: operator. Waits on: new-rules-pilot. Done when: the comparison and observation are recorded in the widening chart's intake.

Handed off 2026-10-16
