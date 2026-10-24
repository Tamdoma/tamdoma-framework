# Chart: capture-session

## Destination

A site capture through page-measure gives the same screenshots and measurements on the storefront fixture (except `timings` and the per-run loopback origin) and finishes a real site in less wall time on this host (D1 O1), because page-measure's per-tab browser ops no longer start a process each.

Route: lifecycle (single-visit debate no, serve-session debate yes, session-transport debate yes)

Handed off 2026-10-19: framework issues/open/capture-visit/single-visit; blepsis issues/open/op-session/serve-session.

Handed off 2026-10-19: framework issues/open/capture-transport/session-transport (after serve-session merged, blepsis bab86d5; single-visit merged, framework c71f316ec, under production-gain D1 O1).

Queued: after owner-completion, state-unknown-keys, criterion-outcomes and sync-identical-ignored (operator 2026-10-19, suite-reshape lanes 3a: "goes last in the queue unless you say first").

## Forks taken

- [spawn-cost](forks/spawn-cost.md): 1a blepsis session for page-measure's per-tab ops, blepsis leaf first; 2a test fakes adapted, assertions kept; 3a counted core run (done: 7,043 calls per core run). Charted inside suite-reshape, moved here by suite-reshape lanes 3a.
- [production-gain](forks/production-gain.md): 1a measured on Stopsol (34 routes): program starts are 39.8% of 437 s at 45 ms per op, so the session is built; 2a bar 20%; 3a remove the second page visit as its own first leaf. D1 O1: value equality on the fixture only; Stopsol proves completion and wall time.

## Open forks

none

## Fog

none

## Off route

- Satellite capture re-navigates the same URL up to five times per page (menu, scrolled, anchor, header-fit); outside this destination's finished-site measurement (C, production-gain notes).
- Shortening `framework:verify`: after suite-reshape lanes 1a the transport saves about 0 s of merge wall time (forks/spawn-cost.md, Findings).

## Pending steps

none
