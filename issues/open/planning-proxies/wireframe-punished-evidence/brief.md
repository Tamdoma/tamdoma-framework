# Brief: wireframe-punished-evidence

## What

No script drops a wireframe lock or writes a topic ban from the punished share. Counts and the punished flag still print per topic; the finalize session decides each lock drop and ban on the counts and records it in the waiver and prohibited-topic entries it already writes, as the borrowed-ban path does. The traceability gate checks that each entry names a real read and topic and has a reason, never the share.

## Why

punished (0 first-page winners and a 0.6 page-two share) was an autopilot pick with "no primary source" (serp-wireframing/forks/evidence.md Q3), yet assembly bans topics from it with no model call (audit-B P16).

Blocked-by: wireframe-readers-move, ia-thin-band (outputs consumed are named in the design).

## Done-criteria

1. A topic with punish-shaped counts keeps its lock unless the finalize session's entry drops it; assembly writes no ban by itself. Proof: own test at the assembly boundary, fail-first.
2. The traceability gate accepts a lock drop or ban entry that names a real read, a real topic and a non-blank reason, whatever the share, and refuses one naming a missing read or topic. Proof: own test, both cases.
3. The finalize session records choice, reason and the counts weighed in those entries. Proof: the record takes function checks only (present, keys valid, reason not blank); the reviewing seat reads the recorded choice on a run the leaf makes anyway or an existing recording, and where neither exists the report states the choice is unproven. No paid call. The wireframe spine replays: where a recorded finalize run has no entry for a topic the script used to ban, the replayed assembly keeps that topic and the report names each changed result. If the stage that compares assembly output with the recording then fails, the seat stops with the operator-blocker exit for a re-record grant rather than patching a recording (D P2).
