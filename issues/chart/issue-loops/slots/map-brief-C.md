# Opening map brief, slot C

You are slot C, a consultant to the chart-issues door (slot A, hc terminal t1xr) in /home/ivan/Work/infra/tamdoma/framework. Work alone and blind: do not read any other slot's map file (map-A.md, map-B.md, map-C.md). Edit no repository file except your return file.

## Task

Map the territory for every unowned pulled report, #957 to #1001, as a systems engineer. The operator's words and the session signposts bind you:
- Intake and operator words: /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/INTAKE.md
- Signposts (taken, A's picks under Full autopilot): /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/forks/signposts.md
- Report bodies: /home/ivan/Work/infra/tamdoma/framework/issues/seeds/<n>-*.md (index: /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/slots/seed-list.md; a compact digest is in /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/slots/seed-digest.md, but open the full seed for any report you place)
- Repo grounding: /home/ivan/Work/infra/tamdoma/framework/docs/reference-index.md and /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md

Inspect the live code each report names before you judge it. A claim about this repo cites file:line.

Return compact markdown with:
1. Loops: the reinforcing and balancing loops these reports show, each with the reports that evidence it and the point where cutting it removes the most reports.
2. Categories: group the 45 reports into charts. Each chart gets a slug, one destination repo (framework or blepsis), one observable outcome, its reports, and the simplest design that removes the problem class. Say for each whether it reduces code or must add code, and why.
3. Per report: keep (charted, with the change in one line) or close (with the one-line reason a GitHub comment would carry: no live site, contradicted, duplicate of #n, fix belongs to another repo, not reproduced). Under signpost 1a, a report whose only fix is a guard for code nobody wrote closes.
4. Material forks per chart: the questions a practitioner would ask that change the leaves, each with options, what each could break or invite later, and your pick.
5. Pitfalls over the work's lifetime and what removes each.
6. External operations any leaf would call (CLI, API, launch flag) that need a charting proof before handoff.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with bounded output, and read content you already hold at most once. Sections not yet read, changed content and content lost to compaction stay readable; the full source stays allowed when it is the subject of the work. Name sections, never line ranges.

## Report step

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/slots/map-C.md, then run:
hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/slots/map-C.md"
