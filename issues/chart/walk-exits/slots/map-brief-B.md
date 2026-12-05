# Opening map brief, slot B

You are slot B, a consultant to the chart-issues door (slot A, hc terminal t1xr) in /home/ivan/Work/infra/tamdoma/framework. Work alone and blind: do not read any other slot's map file (map-A.md, map-B.md, map-C.md). Edit no repository file except your return file.

## Task

Map the territory for the nine handed reports, #1002 to #1010, as a systems engineer. The operator's words and the session signposts bind you:
- Intake, operator words and all nine reports verbatim: /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-exits/INTAKE.md
- Signposts (taken, A's picks under Full autopilot): /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-exits/forks/signposts.md (sections Question and Taken)
- Repo grounding: /home/ivan/Work/infra/tamdoma/framework/docs/reference-index.md and /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md

The reports cite installed consumer copies at older releases. Inspect the current framework source each report names before you judge it (signpost 7a carries 2026-12-02's 1a: chart a report only when current source still has the defect). A claim about this repo cites file:line.

Return compact markdown with:
1. Loops: the reinforcing and balancing loops these reports show, each with the reports that evidence it and the point where cutting it removes the most reports.
2. Charts: group the reports into charts by mechanism (signpost 6a). Each chart gets a slug, one destination repo, one observable outcome, its reports, and the simplest design that removes the problem class. Say for each whether it removes code or must add code, and why.
3. Per report: keep (charted, with the change in one line) or close (with the one-line reason a GitHub comment would carry: already fixed in current source at file:line, contradicted, duplicate of #n, fix belongs to another repo, not reproduced).
4. Material forks per chart: the questions a practitioner would ask that change the leaves, each with options, what each could break or invite later, and your pick.
5. Pitfalls over the work's lifetime and what removes each.
6. External operations any leaf would call (CLI, API, launch flag, paid model run) that need a charting proof before handoff.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with bounded output, and read content you already hold at most once. Sections not yet read, changed content and content lost to compaction stay readable; the full source stays allowed when it is the subject of the work. Name sections, never line ranges.

## Report step

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-exits/slots/map-B.md, then run:
hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-exits/slots/map-B.md"
