# Chart: first-publish-attempt

## Destination

A first publication with no recorded version id resets and redeploys on rerun instead of halting, so a crashed first upload recovers without a manual Worker delete (#562): issues/open/first-publish-attempt, leaf unrecorded-first-publish-reset (lifecycle).

Route: lifecycle

## Forks taken

- [Signposts](forks/signposts.md): session signposts, verbatim copy (original in deploy-account-binding).
- [Unrecorded first publication](forks/unrecorded-first-publication.md): no recorded id resets and redeploys; timing compare and halt deleted; nothing adopted.

## Open forks

none

## Fog

## Off route

- Tagging first publications through the versions pipeline (needs a custom-domain proof; withdrawn by B, C, D).
- Retrying reset holders outside affectedSites (existing behavior, B).

## Pending steps

none

## Mode record

- mode 2026-11-05T14:11:06Z t3k 18bc70d0-f2b3-4e27-9814-97336048e14f: changed list: operator added #561-#563 and the waiting charts (door pane t3k 2026-11-05, words in INTAKE.md); same-session continue into first-publish-attempt (no door reset: door-reset.ts needs old herdr; herdr-app keeps same-session behavior)

## Autopilot

- breach: none
- switch-on: INTAKE.md "Source: operator door pane t3k 2026-11-05"
- signposts: A — original at issues/chart/deploy-account-binding/forks/signposts.md
- consultant: B codex fw-slot-b t62, C pi fw-slot-c t63, D agy fw-slot-d t64, restarted fresh at chart entry 2026-11-05T14:11:06Z (kill and hc run, panes placed); all answered ready
- route: lifecycle
- signposts, the fork pick, final-shape check and handoff review answered by A; consultants fw-slot-b (codex), fw-slot-c (pi), fw-slot-d (agy)
- proof calls: A, 2026-11-05, wrangler 4.54.0 create, redeploy, status and delete of throwaway Worker tamdoma-proof-562 under operator approval A5; cleanup verified absent; recorded in forks/unrecorded-first-publication.md
- usage: USAGE.md
Handed off 2026-11-05
