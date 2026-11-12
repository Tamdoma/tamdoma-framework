# Intake: network-distinct-values

## Scope

Sites in one network must not repeat a value by accident. This chart covers how values are handed out across a network and how repeats are checked. One of six charts split from the 2026-11-09 session map in issues/chart/framework-systemic-wins.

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

Candidate W2 of the session map, copied 2026-11-10 from issues/chart/framework-systemic-wins/slots/map-A.md. Evidence marked (A) was read or run by the door. Evidence marked (agent) came from a read-only fact agent and is not rechecked.

- Class: sites in one network repeat something. Chains B and C, 15 issues (#328, #398, #504, #526, #528, #529, #530, #536, #537, #539, #542, #544, #558, #561, #564).
- Two shapes: a pool smaller than the number of sites (3 about slugs for 10 sites in #537, 2 slugs in #564, 4 providers across 11 lists in #558), found only on a real 10-site network. And a repeat check that compares a hand list of fields: sentences, headings, chrome (verify-network.ts:1738, :1776, :984, agent).
- Change: one helper that hands out distinct values across a network and refuses at plan time when the pool is too small. And a repeat check that reads every visible text slot of the rendered sites and fails any repeat that is not on a short shared-on-purpose list.
- Open: how long the shared-on-purpose list must be (nav labels, legal text). Whether the fixture network can run at 10 sites inside the gate.
