# Intake: batch-library-selection

## Scope

A batch worker should get only the libraries its units need. One of six charts split from the 2026-11-09 session map in issues/chart/framework-systemic-wins.

## Provenance

- Operator: 2026-11-09 door pane t3k, `/chart-issues` note
- Operator: 2026-11-09 door pane t3k, mid-turn scope correction
- Operator: 2026-11-10 door pane t3k, split answer
- Operator: 2026-11-11 door pane t3k, autopilot switch-on and the no-new-issues instruction

## Source: operator 2026-11-09 note

I need you to go through the framework, and find me some wins that will resolve the systemic issues from the past week that we've had and had to fix. Check the merges, and see if there's an underlying issue somewhere. Think about the problem as a systems thinker (feedback loops, reinforcing, balancing, stock and flow analysis). Is there something we can change or fix to make the framework more elegant, faster, more efficient (tokens, speed) without removing the core functionality or by making the functionality even better?

## Source: operator 2026-11-09 scope correction

In fact, you don't even have to look at the past weeks merges, look at the entire framework, and check if you can suggest something.

## Source: operator 2026-11-10 split answer

1a, 2b, 3 - this repo only. Seed the issue into akrogon if needed

## Source: operator 2026-11-11 autopilot switch-on

"1a | 2a | 3b | From now on, do these on autopilot."

Sent while the door was recording that answer: "Don't pull any new issues, finish these first."

A's reading, not operator words: "these" is the rest of this session's chart list in its recorded order (in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix, framework-check-review, topic-theme-fit). The first three picks answer the replan-contract round of in-flight-plan-upgrade and stay the operator's. Nothing new is imported this session.

## Agent findings

Candidate W6 of the session map, copied 2026-11-10 from issues/chart/framework-systemic-wins/slots/map-A.md. Evidence marked (A) was read or run by the door. Evidence marked (agent) came from a read-only fact agent and is not rechecked.

- Mechanism (A): a batch run prints `batch.libraries` whole, while a non-batch run prints only the libraries of its selected subroutines (context-build.ts:259-273).
- Size: 84,229 bytes for dev-assemble-batch on an earlier agent run, not re-measured (agent). Up to 10 workers per wave (meta-batch-slot-1..10).
- Change: pick a batch's libraries by the unit types it carries, as the non-batch path does. Measure, from existing worker transcripts, how much of a worker's first call is read from cache.
- Open: which unit types need which libraries. Whether shared text is cached across workers at all.
