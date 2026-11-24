# Fork notes brief: satellite-state-truth / unit-outputs (slots B and C)

You are a consultant to chart door A (t1xr). Write blind notes for one fork. A and the other consultant work the same fork independently and see nothing of each other until all finish. You start with an empty context: this brief is all you are given.

## Permitted context

- Operator words: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-state-truth/INTAKE.md` section `## Source: operator 2026-11-23 /chart-issues`.
- Sources of this fork: same INTAKE.md, sections `## Source: Tamdoma/tamdoma-framework#800` and `## Source: Tamdoma/tamdoma-framework#856`.
- The fork: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-state-truth/forks/unit-outputs.md` (`## Question` and `### Carries`).
- Carries and locks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-state-truth/forks/signposts.md` sections `## Taken` and `## Needs` (binding: 1a, 3a, 4a, 5a, 8a); CHART.md `## Destination` in the same chart folder.
- Opening map evidence, already shared across slots: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/slots/map-merged.md` sections `## System model`, `## Groups and smallest change (removal first)` (G3 only), `## Past merge mistakes and the rule each would have needed` and `## Rebuttals applied` (the #860 line). Read no other file under any chart's `slots/`.
- Related fork, taken: `forks/build-input-truth.md` `## Taken` in the same chart (read only to avoid overlap).
- Live surface: the framework repo at HEAD (`/home/ivan/Work/infra/tamdoma/framework`), its git history, and `learnings/LESSONS.md`. Consumer evidence you may read, read only, if present on this host: `/home/ivan/Work/personal/MDConsultingNY/rejuvenations-boutique-medspa` (#800) and `/home/ivan/Work/personal/MDConsultingNY/everis-aesthetic-medicine` (#856), and their Claude transcripts under `/home/ivan/.claude/projects/`. Primary documentation of the Claude Code harness (hooks, permissions, sandbox) is allowed through the web or the installed CLI's docs; name the URL or path and date.

## Question

The three questions Q1-Q3 in `forks/unit-outputs.md` `## Question`. Think as a systems thinker: name the loop or stock each defect sits in (who writes the bytes a status is computed from, and when), and prefer the change that removes the fragile part over one that guards it. Check every consumer of a byte or rule you would change before picking. For Q2 and Q3 establish which tools and paths the hooks actually see (Write, Edit, Bash, Read, Grep, Glob; forked-skill workers versus Agent subagents) before picking, and name any external harness behavior a pick relies on so A can prove it at charting.

## Note format

Per question, five parts: your pick with reason and cost; each rejected option with its reason; evidence with tier (`operator`, `practitioner`, `better-than-training`, `model-knowledge`), source (path:line, commit, log line, URL) and date read; pitfalls with what removes each (a part of the option, a charting probe, a leaf done-criterion, or a named operator step); any question you would ask that the fork does not. Also say, per question, which leaf you would put it in and whether it depends on another question's leaf (only a real dependency, never file overlap). Removal before addition. No test as a fix beyond a done-criterion proof, no limit or timeout raise, no count proxy for a model's choice. Name any recorded fixture a change would make stale and whether its re-record needs a paid launch. At most 2000 words.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

Do not edit any file except your return file. No paid launches, live outside calls or full verify. Single focused test files are allowed.

## Report step

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-state-truth/slots/unit-outputs-<B or C>.md`, then run `hc send t1xr "done <B or C>: <return path>"`.
