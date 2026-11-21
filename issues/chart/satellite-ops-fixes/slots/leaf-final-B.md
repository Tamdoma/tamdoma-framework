# Leaf final check B: satellite-ops-fixes

## proposal-binding-scope

No disagreement.

## redesign-carries-reason

- **D1. The no-package operator unit carries text the worker is never told to read.** Criterion 4 gives that unit a `redesign` with the operator's text and no replaced revision. Criterion 6 and the design's site-design.md bullet define `redesign` only "with a replaced revision". The What says prep "names the unit a redesign in its objective", while the design's Objective bullet names "a redesign of the replaced revision", which this unit does not have. Consequence: the correction for my D5 stops at the spec. The operator's reason is required, carried, and has no instruction behind it. Fix: criterion 6 says the new package resolves every listed reason whenever `redesign` is present, and the replaced-package sentence applies when a replaced revision is present. State the objective for the no-package case (unchanged create objective is enough).

## domain-ready-command

- **D2. Criterion 5's "before any outside call" is ambiguous for the transition check.** `purchase-domains.ts:355` runs `canTransitionSiteState` inside the per-site loop, after earlier sites have already made calls. The design says the new check runs "as purchase-domains.ts:355 does". Built that way, a second site's refusal comes after the first site's zone lookup, and the criterion fails. It also leaves open whether the refusal stops the run or only that site, against criterion 4's "the other sites finish". Fix: say "before that site's lookup, site-scoped, reported through `NETWORK_INCOMPLETE`", or "for every planned site before the first lookup, run-level". Pick one.

## gate-status-path-doc

No disagreement.
