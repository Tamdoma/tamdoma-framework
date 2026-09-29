# Brief: plan-expert-fields

## What
`arch-plan-satellite-network/scripts/network-plan.ts` passes the config's `client.expert_name` and `client.expert_title` through to `renderSiteSchema`. `schema-mapper.ts` then emits the QAPage answer author as `Person` with `name` from `expert_name` and `jobTitle` from `expert_title` when an expert is configured, and as `Organization` only when none is.

## Why
live-replay's rehearsal failed at network-comparison:

```text
HALT NETWORK_BUILD_FAILED: check network-comparison failed: Organization != Person (AuditHalt ANSWER_AUTHOR_SHAPE_INCONSISTENT)
```

`network-plan.ts` builds `client: {name, primary_site}` and drops the expert fields, so the mapper falls back to Organization. The recorded dist has Person "Marta Ruiz". The full chain is in `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md`, blocker #6.

## Done-criteria
1. With the satellite fixture config, the real plan script's schema output has QAPage answer authors of type Person, name "Marta Ruiz", and `jobTitle` equal to the configured `expert_title`.
2. A config with no expert still yields an Organization author named for the client.
3. Tests cover both cases through the real plan script, not a hand-built client object.
4. The arch-plan-satellite-network tests, `bun run test:satellite-fixture-network`, `bun run skills:typecheck`, `bun run hooks:typecheck` and `bun run framework:verify` pass.
