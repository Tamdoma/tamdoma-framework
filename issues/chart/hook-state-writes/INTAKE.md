# Intake: hook-state-writes

## Scope

A skill run the orchestrator started must always close. This chart covers how hooks write dispatch state and how a run's outcome is worked out. One of six charts split from the 2026-11-09 session map in issues/chart/framework-systemic-wins.

## Provenance

- Operator: 2026-11-09 door pane t3k, `/chart-issues` note
- Operator: 2026-11-09 door pane t3k, mid-turn scope correction
- Operator: 2026-11-10 door pane t3k, split answer

## Source: operator 2026-11-09 note

I need you to go through the framework, and find me some wins that will resolve the systemic issues from the past week that we've had and had to fix. Check the merges, and see if there's an underlying issue somewhere. Think about the problem as a systems thinker (feedback loops, reinforcing, balancing, stock and flow analysis). Is there something we can change or fix to make the framework more elegant, faster, more efficient (tokens, speed) without removing the core functionality or by making the functionality even better?

## Source: operator 2026-11-09 scope correction

In fact, you don't even have to look at the past weeks merges, look at the entire framework, and check if you can suggest something.

## Source: operator 2026-11-10 split answer

1a, 2b, 3 - this repo only. Seed the issue into akrogon if needed

## Agent findings

Candidate W1 of the session map, copied 2026-11-10 from issues/chart/framework-systemic-wins/slots/map-A.md. Evidence marked (A) was read or run by the door. Evidence marked (agent) came from a read-only fact agent and is not rechecked.

- Class: a dispatched skill never closes. Chain A, 8 issues (#466, #513, #522, #533, #534, #545, #563, #567). Top fix hot spot in 60 days: hook-state-tracking.ts 46, skill-completion.ts 22, hook-state-core.ts 21, advance-phase.ts 19, recheck-completion.ts 16 (A).
- Mechanism (A): all hook state is one file, `.spec/orchestrator/.hook-state.json` (hook-state-core.ts:691-693). Every change reads, edits and rewrites the whole file under one lock file with a 5,000 ms limit (:711, :751-785). On timeout the change throws and is not saved (:1027-1029). The file here is 4,424,804 bytes, 4.1 MB of it `agent_lifecycle`. A consumer file holds 122,913 bytes for 3 dispatches (Stopsol).
- Loop: longer run, bigger file, slower rewrite, more lock timeouts, lost event, dispatch cannot close, new recovery rule, more states.
- Recovery today: recheck-completion.ts, 970 lines, rebuilds the outcome from transcripts (header :1-54, A) with about 46 refusal or unresolved reasons (agent).
- Change: each hook writes its event as its own small file, so there is no shared lock and nothing to lose. One function computes a dispatch's outcome from those events and the worker's log, and can run at any time. Rules that exist only to recover lost writes are deleted.
- Open: which recovery rules exist for lost writes and which for other causes (session restart, killed child, open background shell). Hook time per tool call is unmeasured.
