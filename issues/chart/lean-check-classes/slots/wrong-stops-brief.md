# Fork brief: wrong-stops (slots B, C and D)

You are a consultant seat for the chart-issues door (A) on repo /home/ivan/Work/infra/tamdoma/framework. Your slot letter is in the prompt that pointed you here. Work blind: do not read other slots' `wrong-stops-*.md` notes until yours is written.

## Read

- The fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-check-classes/forks/wrong-stops.md (whole file: four questions and carries).
- Locks and earlier answers: forks/signposts.md (`## Taken`), forks/classes.md (`## Taken`), /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/forks/selection-guard.md (`## Taken`).
- Map facts: slots/map-merged.md sections `## Agreed facts`, `## Where slots differ` (X2-X5) and `## After rebuttals`.
- Live surfaces: `.claude/hooks/` (the four guards, their callers and tests), `.claude/settings.json`, `.git/tamdoma-blocks.jsonl`, `.claude/scoreboard/census.md` and `mixed-read.md`, consumer repos on GitHub through `gh` (read-only).

## Task

For each of the four questions, write compact notes:

1. What the guard protects today, if anything, with the evidence (a recorded case it rightly stopped, or none found and the search you ran). Say whether any part is a protection row for N3.
2. Options (two or three, each stated by what happens for the operator), your recommendation, reason and cost. Name what still catches the failure for each cut (3a).
3. Pitfalls over the work's lifetime and the part of the option, probe or done-criterion that removes each.
4. The smallest proof that the fix is right: one refused input and one allowed neighbour at the real entry point, before and after. Say whether a fast headless end-to-end run is needed or a unit run is enough.
5. Practitioner research from August to December 2026 on path guards, sandbox scoping or false-stop cost in agent harnesses: named people or teams with a track record, first-hand. Add only what map-merged's research lacks. If nothing stronger exists, name the searches you ran.

Also say whether question 1 is a real choice for the operator or a design detail for the leaf.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Limits

Read-only except your return file. No paid model calls. No full test lanes. A single small `bun test <path>` run is allowed when it settles a fact.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-check-classes/slots/wrong-stops-<your slot letter>.md`, under 1,800 words, every claim with its path or command.

Then run: `hc send t4vv "done <your slot letter>: <return path>"`
