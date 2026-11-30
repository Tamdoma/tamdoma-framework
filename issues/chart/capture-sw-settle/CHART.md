# Chart: capture-sw-settle

## Destination

The capture family's tests pass on their first run under full merge load: the service worker refusal is decided by an event in the page rather than a clock, early failures stop their page work, and the settle-bound tests prove their property by event order.

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): A's picks
- [registration-signal](forks/registration-signal.md): init-script registration entries decide the refusal at the settle boundary; the test keeps `/hold` in flight
- [failed-exit](forks/failed-exit.md): abort flag stops page work; `captureSite` awaits `navigate()` after close
- [load-budget](forks/load-budget.md): no budget or lane change; service worker link unproven
- [clock-proofs](forks/clock-proofs.md): held `page.evaluate` released on close replaces the 1800 ms clock lines

## Open forks

## Fog

## Off route

- K4, the shared browser or context lost during the service worker test: no mechanism found and not seen in the lane probe (B rebuttal D1). Reopened only if a field red shows "Target page, context or browser has been closed".
- K2, a late process-wide rejection charged to the test: none logged in B's 7 loaded runs or the door probe.
- Non-capture lane timeouts from the door probe (signpost 1a, recorded only): see `## Autopilot` recorded only.

## Pending steps

none

## Mode record

- mode 2026-11-29T16:15:05Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ae921c00-786e-48c2-91f0-fd22576c3994.jsonl: on full autopilot; handed capture-sw-settle, emdash-start-flakes; consultants B t4jx fw-slot-b (claude claude-fable-5-2 medium, door-created), C t4jy fw-slot-c (agy gemini-4-neon-high high, door-created)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-11-29`
- consultant: B fw-slot-b claude claude-fable-5-2 medium, C fw-slot-c agy gemini-4-neon-high high (door-created)
- signposts: A — original in issues/chart/capture-sw-settle/forks/signposts.md
- route: lifecycle
- friction: 2026-11-29T17:24Z slot B ran 96 CPU busy loops for a load repro, against its map brief ("The door runs the formal load probes"); watcher t1xw reported load 108 on 32 cores during live leaf verifies; A killed the loops at 17:28Z and told B and t1xw
- recorded only: lane probe under CPUQuota=15% (direct/check-a1-lane-q15-1795971233738-3391569.log) also failed "prep review files leave the consumer build output unchanged" (30 s lane limit; field flip 2026-11-23), "join prep hands the live candidate dist to the check and discards it after failure", "form delivery gate > bring_up runs the real check over the local dist through the seam", and "kit site builds through buildEmdashProject's real spawn and fails without the SITE injection" (300 s); outside the handed capture family
- consultant: B restarted as t4kg and C as t4kh before the signposts exchange (seats.yaml); mode line names the earlier t4jx/t4jy
- handed off: issues/open/capture-sw-settle/capture-sw-settle (plan.synthesis, akrogon status valid 2026-11-29T17:01:08Z)
- usage: [USAGE.md](USAGE.md) chart capture-sw-settle - operator wait 45.7 min, operator turns 1; A=76039, B=94791, C=unmeasured output

Handed off 2026-11-29
