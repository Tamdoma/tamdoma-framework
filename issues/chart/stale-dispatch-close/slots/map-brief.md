# Opening map brief (shared across four charts)

You are a chart consultant (slot letter given in your prompt) for a chart door in the framework repo `/home/ivan/Work/infra/tamdoma/framework`. Work alone. Do not read any other slot's map (`map-A.md`, `map-B.md`, `map-C.md`) until told. Change no code, no issue file other than your return file, and no git state.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when citing process text. Code and data you inspect as evidence are cited with path:line.

## Task

Map four charts independently. Each chart's INTAKE.md holds the verbatim GitHub reports (agent-filed, unverified) and the operator's words:

1. `/home/ivan/Work/infra/tamdoma/framework/issues/chart/stale-dispatch-close/INTAKE.md` (#533, #534): recheck-completion cannot close a forked batch that lost both its receipt and SubagentStop, nor a dispatch whose worker and background shell died with a session restart.
2. `/home/ivan/Work/infra/tamdoma/framework/issues/chart/copy-bound-accept/INTAKE.md` (#535): the accept decision for a VERIFY_COPY_BOUND finding halts VERIFY_COPY_VERDICT_INVALID, then advance-phase refuses the halted gate record.
3. `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-spread/INTAKE.md` (#530, #536, #537): cross-site footprints the gates miss (wayfinding heading formulas, design-lane lockup / sticky header / about-idea formula / package stock lines, about titles from a 3-slug pool).
4. `/home/ivan/Work/infra/tamdoma/framework/issues/chart/content-unit-change/INTAKE.md` (#516): write-content cannot retire or add one unit after content phases close.

Verify each report against the framework source on `main` (the reports cite consumer copies at older releases; line numbers may have moved). Say for each report whether its mechanism still holds on `main`, citing path:line.

## Locks and related records (read only what you need)

- `issues/chart/lost-completion-replay/` (#522, handed off and landed): lost-receipt replay. Its CHART.md and forks are locks for chart 1.
- `issues/chart/satellite-walk-unblock/forks/dispatch-close.md` (handed off): trailing hook attachments ignored for terminal; a later terminal stop supersedes a suspended snapshot.
- `issues/chart/sameness-contracts/` (handed off and landed, #526-#530): its Off route holds #530's uncovered part. Locks for chart 3.
- `issues/chart/nav-hierarchy/` (#531, landed): added network-plan rule 5 (nav variety).
- `issues/chart/satellite-walk-unblock/forks/scope-split.md`: why #516 was left open.
- Lessons: `learnings/LESSONS.md` (grep it; 2026-10-29 lines on cross-site repeat and blocking verdicts are relevant).
- Standing design rules: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- Grounding index: `docs/reference-index.md`.

Operator values for every pick: simplicity, function over form, removing over adding, systems thinking, speed and price.

## What to return

One file, per chart a section with:

1. Destination: the observable outcome in one or two sentences, and whether the chart should split or merge with another.
2. Territory map: forks that change the outcome, questions a practitioner would ask, pitfalls over the work's lifetime, and what each option could break or invite later.
3. For each fork: blind notes in five parts: your pick with reason and cost; each rejected option with reason; evidence with tier (operator, practitioner, better-than-training, model-knowledge), source path:line or URL, and date; pitfalls with what removes each; any question the fork should ask that it does not.
4. Proposed leaves: slug, one-line outcome, done-criteria in observable terms, blocked-by. Name any external operation, paid model launch or live run a leaf would need (prefer recorded output).
5. Off route: what to leave out and why.

Keep it compact: notes, not prose.

## Return

Write your file to exactly `/home/ivan/Work/infra/tamdoma/framework/issues/chart/stale-dispatch-close/slots/map-<your slot letter>.md` (`map-B.md` for B, `map-C.md` for C).

When the file is written, run exactly: `hc send t5 "done <your slot letter>: <absolute path of your file>"`
