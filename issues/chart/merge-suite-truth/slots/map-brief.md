# Opening map brief (slots B and C)

You are a consultant to a chart door (slot A, terminal t1xr). The door turns open GitHub issues of the framework repo (`/home/ivan/Work/infra/tamdoma/framework`) into implementation contracts. You map independently. A and the other consultant map the same material, and nobody sees another seat's map until all finish. You are a systems thinker first.

## Inputs

- Operator's words: `issues/chart/merge-suite-truth/INTAKE.md` `## Source: operator 2026-11-23 /chart-issues` (read it, it is the brief behind everything).
- Session signposts (binding, A's picks under full autopilot): `issues/chart/merge-suite-truth/forks/signposts.md` `## Question`, `## Taken`, `## Needs`.
- Intake digest: `issues/chart/merge-suite-truth/slots/intake-digest.md`. The 34 new seeds are the mirrors `issues/seeds/798-*.md` to `803-*.md`, `835-*.md` to `846-*.md`, `848-*.md` to `863-*.md`. Read each mirror you judge.
- Locks: `issues/seeds/835-*.md` to `846-*.md` each hold an `## Operator decision (Ivan Juras, 2026-11-22)` section, taken at import and never re-asked. #835 and #836: fix in the framework, not only on the site; make builds cheaper and catch the mistake earlier by removing or simplifying a step rather than adding another check. #837-#846: verified on Buffalo during the client-review mini-blueprint and canonical in the framework; fix it at the step that makes the defect, so it is caught before the final browser review.
- Live surface: the repo at HEAD (`git -C /home/ivan/Work/infra/tamdoma/framework log -1`). Mirrors cite installed consumer copies of older releases. Check each cited mechanism against HEAD before you trust it.
- Open charts of this door that may already own part of the work: `issues/chart/{page-data-by-script,local-page-plan,independent-fixes,wireframe-brief-control,place-pages,writer-follows-spec}/CHART.md` (Destination and `wait:` lines), and handed-off charts under `issues/chart/` (for example one-home-per-fact, thin-and-geo-templates, truthful-gates, review-by-template, hook-guards).
- History: `issues/merge-attempts.jsonl`, `issues/verify-runs.jsonl`, `git log --since=2026-11-15`, `learnings/LESSONS.md` and `learnings/history/`, and closed leaves under `issues/closed/` (their brief.md and design.md say what earlier fixes intended).

## Task

Write your own territory map, in at most 2500 words:

1. **System model.** Name the reinforcing and balancing loops and the stocks and flows that produce these 34 reports. For example, which stock grows with no outflow, which check is a second copy of another, and which delay hides a defect until a late gate. Say where the real constraint is, with evidence.
2. **Root-cause groups.** Group the 34 seeds by mechanism, not by skill. For each group: the mechanism on HEAD (file and function, verified), the smallest change that removes the whole problem class (removal first, addition only when necessary), and what it could break or invite later.
3. **Delivered, duplicate or owned elsewhere.** For each seed already fixed on HEAD, duplicated, or owned by an open or handed-off chart or closed leaf, give the evidence.
4. **Past merge mistakes.** What earlier leaves in the same areas did that caused re-fixes, reverts, flaky or redundant tests, or limit raises, and the rule that would have prevented it.
5. **Proposed split.** Charts by observable outcome, each with seeds, owner surface, and only actual dependencies between them. Say which chart order the signposts imply.
6. **Forks and pitfalls.** The material questions a practitioner would ask per chart, with your recommended answer and its cost, and the traps over the work's lifetime.
7. **Needs.** Any operator-only need missing from the signposts' `## Needs`.

Mark each claim with its evidence (path and symbol, commit, or log line) and mark low-confidence items. Do not propose tests as fixes. Do not propose raising limits.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

Do not edit any file except your return file. Do not run paid model launches, live calls to outside services, or the full verify suite. Read-only commands and single focused test files are allowed.

## Report step

Write your return file at `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/slots/map-<your slot letter, B or C>.md`, then run `hc send t1xr "done <your slot letter>: <return path>"`.
