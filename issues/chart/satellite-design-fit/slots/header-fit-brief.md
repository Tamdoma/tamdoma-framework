# Fork notes brief: satellite-design-fit / header-fit-at-save (slots B and C)

You are a consultant to chart door A (t1xr). Write blind notes for one fork. A and the other consultant work the same fork independently and see nothing of each other until all finish. You start with an empty context: this brief is all you are given.

## Permitted context

- Operator words: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-fit/INTAKE.md` section `## Source: operator 2026-11-23 /chart-issues`.
- Source of this fork: same INTAKE.md, section `## Source: Tamdoma/tamdoma-framework#863`.
- The fork: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-fit/forks/header-fit-at-save.md` (`## Question` and `### Carries`).
- Carries and locks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-fit/forks/signposts.md` sections `## Taken` and `## Needs` (binding: 1a, 3a, 4a, 5a, 6a, 8a); CHART.md `## Destination` in the same chart folder.
- Opening map evidence, already shared across slots: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/slots/map-merged.md` sections `## System model`, `## Groups and smallest change (removal first)` (G5 only), `## Past merge mistakes and the rule each would have needed` and `## Rebuttals applied` (the #863 line). Read no other file under any chart's `slots/`.
- Related fork: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-fit/forks/photo-as-supplied.md` (read only to avoid overlap).
- Live surface: the framework repo at HEAD (`/home/ivan/Work/infra/tamdoma/framework`), its git history (the phone-chrome-fit and package-chrome-measure commits are relevant), and `learnings/LESSONS.md`. The consumer repo of #863 is not on this host.

## Question

The three questions Q1-Q3 in `forks/header-fit-at-save.md` `## Question`. Think as a systems thinker: name the loop each defect sits in (who makes the header bytes, who first senses a misfit, and what each late catch costs), and prefer the change that removes the fragile part over one that guards it. Check every consumer of what you would change (the save check's callers and tests, the review's measured cross-check, recorded fixtures) before picking. Verify, from code, whether the prepare-mode preview the save check already renders shows the same header bytes the built page shows at 360px (same chrome, stylesheet, fonts, logo and renderer version), and say what differs.

## Note format

Per question, five parts: your pick with reason and cost; each rejected option with its reason; evidence with tier (`operator`, `practitioner`, `better-than-training`, `model-knowledge`), source (path and function, commit, log line, URL) and date read; pitfalls with what removes each (a part of the option, a charting probe, a leaf done-criterion, or a named operator step); any question you would ask that the fork does not. Also say which leaf you would put each question in and whether it depends on another leaf (only a real dependency, never file overlap). Removal before addition. No test as a fix beyond a done-criterion proof, no limit or timeout raise, no count proxy for a model's choice. Name any recorded fixture a change would make stale and whether its re-record needs a paid launch. At most 2000 words.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

Do not edit any file except your return file. No paid launches, live outside calls or full verify. Single focused test files are allowed.

## Report step

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-fit/slots/header-fit-<B or C>.md`, then run `hc send t1xr "done <B or C>: <return path>"`.
