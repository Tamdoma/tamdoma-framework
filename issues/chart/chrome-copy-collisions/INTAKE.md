# Intake: chrome-copy-collisions

## Scope
One leaf: the chrome-copy step writes per-site chrome strings that do not collide across peers, so the chrome repeat check passes on the first build.

## Provenance
- Legacy path: issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md (#14, #21)
- Operator: 2026-09-29 watch session messages

## Source: operator 2026-09-29
"yes, but can we make this just complete in 30 mins or so? Any path for that, without sacrificing the build quality?" Operator accepted O1: live-replay hands off without fixing #21, and #21 moves to a follow-up leaf.

## Agent findings
Rehearsal R11 on run 18's tree: the build and gate chrome check found collisions across the 4 sites. The 404 body "This page does not exist or has moved. Start again from the home page." is identical on all sites, and `not_found.return_link` is identical for site-1 and site-2. The seat hand-patched one collision per build cycle, at about 30 minutes each. `write-satellite-content/subroutines/shared/chrome-copy-instruction.md` gives workers no peer strings, so independent workers converge on conventional phrasing. The check is `test-audit-satellite-network/scripts/chrome-repeat.ts`, scoped to strings of 4 or more words since live-replay #14.
