# Chart: parity-settle-wait

## Destination

verify-variant-parity scenarios read their declared start and end state with a bounded 100 ms poll inside one deadline (5,000 ms plus declared waits) instead of one read after fixed sleeps, so `test:variant-parity` and the post-build gate stop failing correct work on a busy machine (Tamdoma/tamdoma-framework#579). Destination repo: framework.

Route: lifecycle

## Forks taken

- [Settle the scenario reads](forks/settle-read.md): A's pick, poll start and end in one snapshot within one scenario deadline, actions unchanged, scenario path only, one contract sentence, late-reveal fixture as proof (B dissent on the proof recorded).
- [Signposts](forks/signposts.md): 2026-11-08 session signposts with the 2026-11-09 correction, verbatim copy (original in ended-child-launches).

## Open forks

## Fog

## Off route

- Fixed 200 ms sleeps in sectionBoxes and the reduced-motion/js-off visibility contexts: no observed failure; layout and visibility need different readiness rules (settle-read Q4).
- Retries, quarantine, waiver flags: off route by the 2026-10-11 lock and signpost 6a.
- #577, #578 (other suite-only failures, different mechanisms) and the discard/remote-image one-off failures in the intake: outside the handed list, recorded only.

## Pending steps

none

## Mode record

- mode 2026-11-09T09:03:32Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bce7cb5d-3813-4e3a-9f53-83de348f8f34.jsonl: on full autopilot (signposts: A, the 2026-11-08 door session's record at issues/chart/ended-child-launches/forks/signposts.md, corrected 2026-11-09 by the operator's test approval); handed: #564 (pool-slug-repeat, next), #579 (parity-settle-wait), #576 (image-generation-lane); consultants B codex gpt-6.1-sol high t10b fw-slot-b (door-created; restart on chart entry); instructions operator door pane t3k 2026-11-08T12:22Z, verbatim: "w-framework herdr tab is the watcher so nudge it when you're done." Scope: when the autopilot pass ends, A sends one nudge to the watcher terminal t6
- mode 2026-11-09T09:17:20Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bce7cb5d-3813-4e3a-9f53-83de348f8f34.jsonl: handover 2026-11-09T09:17:20Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/parity-settle-wait/door-reset.log: handed parity-settle-wait (#579; next), image-generation-lane (#576); pool-slug-repeat handed off 2026-11-09 (1 leaf: network-distinct-slugs #564); consultants B codex gpt-6.1-sol high t10s fw-slot-b (door-created; restart on chart entry); signposts issues/chart/ended-child-launches/forks/signposts.md (with the 2026-11-09 correction); instructions operator door pane t3k 2026-11-08T12:22Z, verbatim: "w-framework herdr tab is the watcher so nudge it when you're done." Scope: when the autopilot pass ends (every handed chart handed off, closed or waiting), A sends one nudge to the watcher terminal t6 naming the handed-off leaves and the waits; operator door pane t3k 2026-11-09, verbatim: "o2 - I approve all the tests immediately. Use slot b as a consultant." Scope: standing grant approval for this session's charting proofs (recorded per leaf grant with bounds) and slot B as consultant
- mode 2026-11-09T09:17:46Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7fe29346-11d4-4350-9ece-79ad3d13e605.jsonl: continue autopilot (handover 2026-11-09T09:17:20Z)

## Autopilot

- breach: none
- switch-on: INTAKE.md "Source: operator door pane t3k 2026-11-09"
- consultant: B codex gpt-6.1-sol high (door-created, t10b, restarted as t10s in pool-slug-repeat, restarted as t10v on entry here 2026-11-09; map, rebuttal, final check and leaf review all collected, no drop)
- signposts: A — original at issues/chart/ended-child-launches/forks/signposts.md
- route: lifecycle
- handed off: framework variant-parity-settle/scenario-settle-read (sources Tamdoma/tamdoma-framework#579)
- recorded only: #577, #578 and the discard/remote-image one-off failures in #579's intake (outside the handed list); akrogon flaky entries not re-listed on this handover continuation
- friction: #579's cause not reproduced (host load avg 42, CDP throttle 1/6/20x); the leaf proves the read strategy, not the incident's cause
- usage: USAGE.md, chart parity-settle-wait - operator wait 14.9 min, operator turns 1; A=41094, B=22922 output (at handoff marker; review showed A=34908, B=19665)

Handed off 2026-11-09
