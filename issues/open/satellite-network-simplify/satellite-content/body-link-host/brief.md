# Brief: body-link-host

## What
1. The batch worker path (`write-satellite-batch/SKILL.md`, the `meta-batch-slot-N` skills and the batch handoff content they read) tells the worker to place `[[BODY_LINK_HOST]]` on every page whose brief plans a body client link, with the same rule `write-satellite-content` already gives its per-page writers. One source of the rule, referenced, not copied into every slot.
2. `checkLinkPayload` in `test-audit-satellite-network/scripts/audit-core.ts` treats a planned client link as satisfied-by-refusal only when `04-content/refusals.json` records a refusal for that page and planned target. Any other missing planned link still fails.

## Why
live-replay's run-13 rehearsal failed the site-2 network-build audit:

```text
CLIENT_LINK_PAYLOAD_MISSING planned 16, present 15; missing: {slug saguaro-mechanical, route /best-water-heaters/saguaro-mechanical, position body, reason planned_position_mismatch}
```

The worker never placed the sentinel because nothing tells it to. The weaver recorded a `no_natural_host` refusal, finalize dropped the link, and the audit, which reads only `link-plan.json`, failed the build. The full chain is in `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md`, blocker #5.

## Done-criteria
1. Batch worker instructions name `[[BODY_LINK_HOST]]` placement for briefs with a planned body link, and a test or check proves the instruction reaches the batch worker.
2. `checkLinkPayload` passes a missing planned link only when a matching refusal is recorded. Tests cover: link present passes, refused-and-missing passes, missing with no refusal fails, refusal for a different target fails.
3. The audit report still lists refused links so they stay visible.
4. The write-satellite-content, write-satellite-batch and test-audit-satellite-network tests, `bun run test:satellite-fixture-network`, `bun run skills:typecheck`, `bun run hooks:typecheck` and `bun run framework:verify` pass.
