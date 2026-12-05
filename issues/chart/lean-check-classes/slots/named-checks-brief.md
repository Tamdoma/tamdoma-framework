# Fork brief: named-checks (slots B, C and D)

You are a consultant seat for the chart-issues door (A) on repo /home/ivan/Work/infra/tamdoma/framework. Your slot letter is in the prompt that pointed you here. Work blind: do not read other slots' `named-checks-*.md` notes until yours is written.

## Read

- The fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-check-classes/forks/named-checks.md (whole file: three questions and carries).
- Locks and earlier answers: forks/signposts.md (`## Taken`), forks/classes.md (`## Taken`), forks/wrong-stops.md (`## Taken`), forks/admission.md (`## Findings`).
- Map facts: slots/map-merged.md sections `## Agreed facts`, `## Where slots differ` (E5, E6, E10, X9, X12) and `## After rebuttals`.
- Live surfaces: `.claude/hooks/` (`.claude/skills/*/verification-gates.json` outside dev-build-astro and dev-build-emdash, the checker scripts those gates and the named judges run, the skill text that calls them, their tests), `.claude/settings.json`, `.git/tamdoma-blocks.jsonl`, `.claude/scoreboard/census.md` and `mixed-read.md`, consumer repos on GitHub through `gh` (read-only).

## Task

For each of the four questions, write compact notes:

1. What the guard protects today, if anything, with the evidence (a recorded case it rightly stopped, or none found and the search you ran). Say whether any part is a protection row for N3.
2. Options (two or three, each stated by what happens for the operator), your recommendation, reason and cost. Name what still catches the failure for each cut (3a).
3. Pitfalls over the work's lifetime and the part of the option, probe or done-criterion that removes each.
4. The smallest proof that the fix is right: one refused input and one allowed neighbour at the real entry point, before and after. Say whether a fast headless end-to-end run is needed or a unit run is enough.
5. Practitioner research from August to December 2026 on retiring blocking quality gates or turning them into evidence for a reviewing model, LLM-as-judge versus scripted checks for content and design quality: named people or teams with a track record, first-hand. Add only what map-merged's research lacks. If nothing stronger exists, name the searches you ran.

For every question say whether it is a real choice for the operator by name, already decided by a taken answer, or a leaf detail. For questions 1 and 2 give a per-check table: skill, gate or script, what it stops, class (protection, objective fact, quality score, walk, astro-lane), recorded stops and source, what still catches it if cut, your recommendation. Mark which rows truly need an operator name decision.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Limits

Read-only except your return file. No paid model calls. No full test lanes. A single small `bun test <path>` run is allowed when it settles a fact.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-check-classes/slots/named-checks-<your slot letter>.md`, under 2,200 words, every claim with its path or command.

Then run: `hc send t4vv "done <your slot letter>: <return path>"`
