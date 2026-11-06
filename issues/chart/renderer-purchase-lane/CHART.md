# Chart: renderer purchase lane reads live registrar replies and runs from a checked-in script

## Destination

The renderer purchase lane buys an approved domain through a checked-in script, reads availability from the live domain-check reply shape with numeric prices, reports the live registration state truthfully (no success-shaped timeout), and is tested against recorded real replies.

Route: lifecycle

## Forks taken

- [lane-contract](forks/lane-contract.md): A's pick 1a 2a 3a. One checked-in script owns the billable sequence and saves each site at once. One documented reply shape each, with fixtures captured from real replies. A status read before any POST reconciles reruns, and the poll never ends success-shaped.

## Open forks

none

## Fog

## Off route

- Caps across runs: caps reset at the start of every run, so purchases split across runs can exceed max_network_spend or max_account_spend in total at unchanged prices. This is a pre-existing gap and not in #506-#508. Building it needs a priced, approval-linked purchase record (forks/lane-contract.md, final2 checks). Left for a later door.
- Account locks in code: no lock code exists. Locks stay a prose step (B dissents).
- Zone and activation code for newly registered domains: auto_zone_branch is blocked_pending_smoke_test. This stays a prose step.
- The 5 consumer domains bought 2026-10-30 (MDConsultingNY/see-beyond-beauty): consumer ledgers were corrected by hand. Recorded only.

## Pending steps

none

## Mode record

- mode 2026-11-01T05:55:35Z wA:pMT 4fbf5fdd-7958-4fcc-b3ec-52fc2bf9ef80: on handed: all new issues (#506-#520, issues/seeds pulled 2026-11-01); consultants B codex wA:p1PH, C pi wA:p1PJ
- mode 2026-11-01T06:39:57Z wA:pMT 4fbf5fdd-7958-4fcc-b3ec-52fc2bf9ef80: handover 2026-11-01T06:39:57Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-purchase-lane/slots/door-reset.log: handed renderer-purchase-lane (#506, #507, #508; next), site-identity (#512, #518; starting record issues/chart/satellite-walk-unblock/forks/site-identity.md); consultants B codex wA:p1PH, C pi wA:p1PJ; instructions operator mid-turn message in door pane wA:pMT 2026-11-01: "when you're done, nudge watch-framework tab agent (watcher)." Scope: after each handoff in this autopilot run, sent once for satellite-walk-unblock (watcher pane wA:pF9, tab watch-framework)
- mode 2026-11-01T06:40:45Z wA:pMT 9326ff42-8367-4850-99e5-e8578cfbd991: continue autopilot (handover 2026-11-01T06:39:57Z)
- mode 2026-11-01T07:00:44Z wA:pMT 9326ff42-8367-4850-99e5-e8578cfbd991: handover 2026-11-01T07:00:44Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-identity/slots/door-reset.log: handed site-identity (#512, #518; next; starting record issues/chart/satellite-walk-unblock/forks/site-identity.md), renderer-purchase-lane (#506, #507, #508; waiting on operator need CF_REGISTRAR_PROOF_TOKEN, see its Autopilot wait line); consultants B codex wA:p1PH, C pi wA:p1PJ; instructions operator mid-turn message in door pane wA:pMT 2026-11-01: "when you're done, nudge watch-framework tab agent (watcher)." Scope: after each handoff in this autopilot run, sent once for satellite-walk-unblock (watcher pane wA:pF9, tab watch-framework)

## Autopilot

- switch-on: INTAKE.md "Source: operator door pane wA:pMT 2026-11-01T05:55:35Z"
- consultant: B codex wA:p1PH, C pi wA:p1PJ (no loss); restart them before this chart's first consultant exchange
- route: lifecycle
- consultant: B codex wA:p1PH and C pi wA:p1PJ restarted fresh at chart entry (no loss); lane-contract blind notes, one rebuttal each, four focused final-shape checks
- wait: operator need: a Cloudflare API token for one hosting account (Account Registrar read and Zone read) saved as CF_REGISTRAR_PROOF_TOKEN in /home/ivan/Work/infra/tamdoma/framework/.env, plus that account's id and one domain registered through the API on it, given in the door pane. Needed for read-only proof captures: domain-check (registrable and unregistrable), registration-status (owned and unowned), zones list. — next: run the proofs, write fixtures and readiness proofs, propose the leaf split, then the handoff review
- wait cleared 2026-11-05: operator "a3 - remove this issue completely, we're not testing that for now"; #506, #507, #508 closed on GitHub via akrogon close; no leaf.
Closed 2026-11-05: dropped by operator; no leaf.
