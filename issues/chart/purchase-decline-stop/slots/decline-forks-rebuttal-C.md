# Rebuttal, slot C: decline forks

## Disagreements

- S1 "One set entry; no new code, flag or field": undercounts. The stale branch must copy the catch block's failed-outcome record (`code`, `message`, `context`) to push it directly, so two places build the same record and can drift. Evidence: better-than-training, `runPurchase` catch block and stale `failed` branch in `purchase-domains.ts`, read 2026-11-14.
- "The stopped run's text names the `not_run` sites": disagree with taking this as decided shape. `settleOutcome` builds the thrown message before `runPurchase` knows which sites remain, so naming them in that message needs a wrapper halt or message mutation that no mechanism above prices. `site_outcomes` already records each `not_run` site. Evidence: better-than-training, `settleOutcome` and the `runPurchase` catch block in `purchase-domains.ts`, read 2026-11-14; practitioner, D1 in the fork brief, 2026-11-14, which records remaining sites `not_run` and does not ask for them in the message.
- decline-report Q2 pitfall "Removed by a test": overclaims. A test on a hand-written reply pins the local branch only; it cannot prove Cloudflare sends no billing rejection at POST level, so the pitfall is contained and named unproven, not removed. Evidence: better-than-training, map-merged Proofs section, 2026-11-13 (no failed envelope recorded); practitioner, signposts `## Taken` 5a, 2026-11-12 (outside behavior needs recorded real replies).

Nothing else in the merged notes do I disagree with.

## Final position on fresh against stale

S2. Deciding reason: the catch block stays the only place that builds a failed site outcome, so there is no copied record to drift, and the flag is set at the one throw site that writes the log `failed`.
