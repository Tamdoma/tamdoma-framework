# Final-shape check brief, chart independent-fixes, slot D, autopilot round 1, check 3

You are consultant slot D for the chart-issues door (A, hc address t1xr). Read-only: change no file except your return files.

## Task

Check 2 found defects. A's corrections to two forks change the contract, so each gets one more focused check (#705 and #708 record now: their corrections only restate). For each fork below, read the check-3 file and the earlier shapes it names and check it for concrete defects: a marked correction that is wrong, a part that conflicts with a lock or a signpost, a mechanism that will not work as written (name the path and line that shows it), or a trap the shape leaves open. Do not re-argue a pick only because you preferred another option; your dissent from the rebuttal is already recorded. Write "No defect." when you find none. The two forks touch separate code, so they are batched in one exchange. Check only the [c3] items and how they interact with the base items.

Context you may use: /home/ivan/Work/infra/tamdoma/framework/issues/chart/independent-fixes/INTAKE.md, the locks forks/seed-decision-705.md and forks/seed-decision-716.md, forks/signposts.md ("## Taken", "## Needs"), your own map slots/map-D.md and your rebuttals slots/*-rebuttal-D.md and first and second checks slots/*-final-check-D.md and slots/*-final-check-2-D.md (all under /home/ivan/Work/infra/tamdoma/framework/issues/chart/independent-fixes/), and the live code. Do not read other slots' files.

All paths below are under /home/ivan/Work/infra/tamdoma/framework/issues/chart/independent-fixes/slots/.

| Fork | Check-3 shape | Your return file |
|---|---|---|
| #715 homepage-photo-subjects | homepage-photo-subjects-final-shape-3.md | homepage-photo-subjects-final-check-3-D.md |
| #716 office-coordinates | office-coordinates-final-shape-3.md | office-coordinates-final-check-3-D.md |

Each return file under 20 lines.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges.

## Return

Write both return files, then run: hc send t1xr "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/independent-fixes/slots/office-coordinates-final-check-3-D.md"
