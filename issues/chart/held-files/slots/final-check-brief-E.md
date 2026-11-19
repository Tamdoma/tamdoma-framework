# Final-shape check brief: held-files, slot E

You are slot E. A has picked both forks under full autopilot. Read the two fork files, sections `## Question` (the round) and `## Taken` (the final shape):

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/held-files/forks/crawl-project-file.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/held-files/forks/held-print-shape.md

Marked corrections taken from the rebuttals (round: rebuttals of slots/map-merged.md): (1) both pull paths download into a scratch folder under `.temp/`, strip `*.seospider` and `*.dbseospider` there, then move into `raw/` before the manifest; the scratch folder is deleted on success and failure (B, C, D); (2) the `.seospider` branch of `classifyFileEntry` is removed (C); (3) single-path groups keep today's full line, closing reader-command line only when a group is collapsed, no group cap (C, D, E); (4) advance-phase stdout gets the same summary (C, D, E).

## Task

One focused check: does the final shape contradict code at HEAD (read-only re-checks allowed), a lock in /home/ivan/Work/infra/tamdoma/framework/issues/chart/held-files/forks/signposts.md `## Taken`, or a binding in /home/ivan/Work/infra/tamdoma/framework/issues/closed/hold-report/held-file-list/design.md beyond the recorded readers-wording amendment? Check especially: whether `fsp.rename` from `.temp/` into `seo/` works on the same filesystem in both pull paths (`integrations/seo-spider/shared.ts` fresh pull and `stageSkippedRun`), whether anything else reads `raw/*.seospider` or a staging folder name, and whether the grouped form can still grow without bound. Answer "accept" or "accept with corrections" or "reject", each correction with evidence. Under 25 lines.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write your check to /home/ivan/Work/infra/tamdoma/framework/issues/chart/held-files/slots/final-check-E.md, then run:

hc send t1xr "done E: /home/ivan/Work/infra/tamdoma/framework/issues/chart/held-files/slots/final-check-E.md"
