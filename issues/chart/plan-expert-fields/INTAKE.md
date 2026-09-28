# Intake: plan-expert-fields

## Scope
One leaf under satellite-network-simplify/satellite-foundation: `network-plan.ts` passes `client.expert_name` and `client.expert_title` into `renderSiteSchema`, and `schema-mapper.ts` emits a Person answer author with `jobTitle`. Unblocks live-replay.

## Provenance
- Legacy path: issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md, blocker #6
- Operator: 2026-09-28 watch session messages

## Source: operator 2026-09-28
Restart them, don't ask me. If something's not working, you should be doing those things. The intent is for me not to be here at all. You are my complete replacement.
it's fine, whatever needs to be done
We can't have it run for hours anymore.
instruct it to only focus on what's failed and move from there.

## Agent findings
live-replay rehearsal, network-comparison after the #5 stand-in:

    HALT NETWORK_BUILD_FAILED: check network-comparison failed: Organization != Person
    (AuditHalt ANSWER_AUTHOR_SHAPE_INCONSISTENT, audit-core.ts networkQAChecks)

Chain from the report:
1. Fixture config sets `client.expert_name: "Marta Ruiz"` plus `expert_title`.
2. `network-plan.ts` builds `client: {name, primary_site}` (:513-514, passed at :687) and drops the expert fields.
3. `schema-mapper.ts:332` sees `expert_name === undefined` and emits `answer_author.type: Organization`. The recorded dist has Person "Marta Ruiz".
4. The mapper has no `expert_title` to `jobTitle` handling. Recorded output carries it.
