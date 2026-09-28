# Intake: body-link-host

## Scope
One leaf under satellite-network-simplify/satellite-content: batch workers are told to place `[[BODY_LINK_HOST]]`, and `checkLinkPayload` in audit-core honours recorded refusals instead of demanding a refused planned link. Unblocks live-replay.

## Provenance
- Legacy path: issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md, blocker #5
- Operator: 2026-09-28 watch session messages

## Source: operator 2026-09-28
Restart them, don't ask me. If something's not working, you should be doing those things. The intent is for me not to be here at all. You are my complete replacement.
it's fine, whatever needs to be done
where is it, keep it moving
We can't have it run for hours anymore.
instruct it to only focus on what's failed and move from there.

## Agent findings
live-replay's run-13 rehearsal, network-build audit on site-2:

    HALT NETWORK_BUILD_FAILED site=site-2: site site-2 audit: CLIENT_LINK_PAYLOAD_MISSING
    planned 16, present 15; missing: {slug saguaro-mechanical,
    route /best-water-heaters/saguaro-mechanical, position body,
    reason planned_position_mismatch}

Chain from the report:
1. The batch worker emitted no `[[BODY_LINK_HOST]]` sentinel. `write-satellite-batch/SKILL.md`, `meta-batch-slot-N/SKILL.md` and the batch handoff never mention it.
2. `injectClientLink` (content-weaver-contract.ts) recorded a `no_natural_host` refusal in `04-content/refusals.json`, and the manifest omits the link (finalize-network.ts:195-201).
3. `checkLinkPayload` (test-audit-satellite-network/scripts/audit-core.ts) reads `link-plan.json`, not refusals, and demands the planned body link.
