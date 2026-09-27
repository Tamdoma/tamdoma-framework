# Chart: satellite-update-loop

## Destination
An operator can turn an approved maintenance suggestion for a live satellite site into a new or refreshed page, rebuild that site with its pinned renderer version, pass the final-byte audit and the operator gate, and redeploy, without touching the other sites or hand-editing the ledger.

## Forks taken
- [update-loop](forks/update-loop.md): Q40 re-run v2 on affected sites, Q41 auto-apply, Q42 gate every cycle, Q43 frozen renderer versions, Q44 scripted discard.

## Open forks
None.

## Fog
None.

## Off route
- Renderer version pin: decided in satellite-network-simplify Q16.
- Suggestion generation: write-satellite-publish-cadence stays. Only its page source, new-article page kind, cross-site title dedup and `--apply` record change (L1).

## Handoff choices
- Debate: no (operator 2026-09-26 "Approved").
- Destination: amendments A3-A8 to unstarted satellite-network-simplify leaves (research-pools, plan-script, content-batch, satellite-build, satellite-review, blueprint-route) plus new issue satellite-update-loop with leaves cadence-apply, update-discard, update-replay.

## Related charts
- Depends on satellite-network-simplify's renderer and build record.
Handed off 2026-09-26
