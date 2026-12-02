# Brief: pagespeed-lab-pool

## What

Land the operator's port of the two decided speed changes in `integrations/pagespeed/commands/collect.ts`, `integrations/pagespeed/README.md` and `integrations/tests/pagespeed.test.ts`: the PSI lab pass runs six URLs at a time, one URL's mobile and desktop calls stay in turn and never overlap, and the CrUX field pass runs alongside the lab pass instead of after it. The port's bytes are in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ownerless-reports/slots/955-port.patch` (taken with `git diff` from the main checkout on 2026-12-01; applies cleanly to origin/main 62a67b1670). Start from it; add only the cases the criteria below need and the fixes planning or review name. The door stashes the main checkout's copy at handoff, so the landed bytes may differ from it. Observable: lab calls for different URLs run at the same time, and the field pass no longer waits for the lab pass, with the same output files.

## Why

The serial lab pass made a full collect take hours (#955). The operator decided to integrate now only these two changes (decision of 2026-12-01).

## Done-criteria

1. A collect over more than six URLs has at most six URLs' lab calls in flight at once, and at least two URLs in flight at once when more than one remains. Proof: own-test form over a stubbed fetch with recorded responses, the new cases failing on the base first.
2. For any one URL, its mobile and desktop lab calls never overlap in time.
3. The field pass starts before the lab pass ends, and both passes' results land in `pagespeed.json` and `pagespeed-samples.json` in the shapes they have today. Two existing behaviors change by design and their cases change with them: retry waits no longer follow one fixed order across calls, because PSI retries interleave with the CrUX pace, and calls already in flight when quota is hit still finish while their URLs start no further call. Every other behavior the existing pagespeed cases cover is unchanged.
4. Stops, per kind: a lab quota hit starts no new lab call, lets the field pass complete, and reports quota as today; a hold in a lab call starts no new URL and fails the collect after both passes settle; a hold in the field pass lets the lab pass complete, then fails the collect. No write happens after the collect returns.
