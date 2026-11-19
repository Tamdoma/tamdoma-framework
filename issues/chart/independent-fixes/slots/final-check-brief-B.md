# Final-shape check brief, chart independent-fixes, slot B, autopilot round 1

You are consultant slot B for the chart-issues door (A, hc address t1xr). Read-only: change no file except your return files.

## Task

A answered each fork's round 1 under full autopilot. Each pick adds a mechanism or changes a contract, so before A records it, each proposed final shape gets one focused check. For each fork below, read only that final-shape file and check it for concrete defects: a marked correction that is wrong, a part that conflicts with a lock or a signpost, a mechanism that will not work as written (name the path and line that shows it), or a trap the shape leaves open. Do not re-argue a pick only because you preferred another option; your dissent from the rebuttal is already recorded. Write "No defect." when you find none. The five forks touch separate code, so they are batched in one exchange.

Context you may use: /home/ivan/Work/infra/tamdoma/framework/issues/chart/independent-fixes/INTAKE.md, the locks forks/seed-decision-705.md and forks/seed-decision-716.md, forks/signposts.md ("## Taken", "## Needs"), your own map slots/map-B.md and your rebuttals slots/*-rebuttal-B.md (all under /home/ivan/Work/infra/tamdoma/framework/issues/chart/independent-fixes/), and the live code. Do not read other slots' files.

All paths below are under /home/ivan/Work/infra/tamdoma/framework/issues/chart/independent-fixes/slots/.

| Fork | Final shape | Your return file |
|---|---|---|
| #705 temp-root-restore | temp-root-restore-final-shape.md | temp-root-restore-final-check-B.md |
| #706 dilutor-attestation | dilutor-attestation-final-shape.md | dilutor-attestation-final-check-B.md |
| #708 mockup-content-evidence | mockup-content-evidence-final-shape.md | mockup-content-evidence-final-check-B.md |
| #715 homepage-photo-subjects | homepage-photo-subjects-final-shape.md | homepage-photo-subjects-final-check-B.md |
| #716 office-coordinates | office-coordinates-final-shape.md | office-coordinates-final-check-B.md |

Each return file under 25 lines.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges.

## Return

Write all five return files, then run: hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/independent-fixes/slots/office-coordinates-final-check-B.md"
