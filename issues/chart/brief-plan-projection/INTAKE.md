# Intake: brief-plan-projection

## Scope
One leaf under satellite-network-simplify/satellite-content: `prepare-briefs.ts` projects `client_link` and every other plan-derived brief field to the brief schema shape, proven on real plan-script output. Unblocks live-replay.

## Provenance
- Legacy path: issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md
- Operator: 2026-09-28 watch session messages

## Source: operator 2026-09-28
Restart them, don't ask me. If something's not working, you should be doing those things. Seed the issue to akrogon if the skill doesn't tell you to do that. The intent is for me not to be here at all. You are my complete replacement.
it's fine, whatever needs to be done

## Agent findings
live-replay failed blocked@implement after run 9:

    PREP_BRIEF_SCHEMA_INVALID: site-1/valve-maintenance: /client_link must NOT have additional properties (schema: #/properties/client_link/additionalProperties)

Confirmed in code: `prepare-briefs.ts:230` `clientLinkFor` returns `{...entry.client_link, qa_client_cta?}` unprojected. Other brief fields fed from plan or network inputs (`provider_context` from geography, `proper_noun_allowlist`, `banned_tokens`) are also passed through without projection.
