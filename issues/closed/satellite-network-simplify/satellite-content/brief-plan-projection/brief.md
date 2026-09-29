# Brief: brief-plan-projection

## What
`write-satellite-content/scripts/prepare-briefs.ts` builds every page brief field from plan output by explicit projection to the `page-brief.schema.json` shape, never by spreading plan objects. `clientLinkFor` returns exactly `{url, anchor_type, anchor_text, position, qa_client_cta?}` and drops plan-only fields such as `body_link_planning`. Every other brief field sourced from plan or network files (`provider_context`, `proper_noun_allowlist`, `banned_tokens`, `update`, and any other) is checked the same way.

content-prep is then proven on output from the real plan script, not hand-written plan fixtures, so the brief schema can't be broken by fields plan adds.

## Why
live-replay's live run 9 halted at content-prep:

```text
PREP_BRIEF_SCHEMA_INVALID: site-1/valve-maintenance: /client_link must NOT have additional properties (schema: #/properties/client_link/additionalProperties)
```

Plan writes `client_link` with a `body_link_planning` object, and `clientLinkFor` spreads it into briefs. brief-dilutor-shape fixed the same defect for dilutors only. Both slipped through because content-prep tests use plan fixtures without plan-script extras. The reproduction is in `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md`, blocker #3.

## Done-criteria
1. `clientLinkFor` projects to exactly the schema's `client_link` properties. A link-plan entry carrying `body_link_planning` yields a schema-valid brief.
2. No brief field is built by spreading a plan or network object. Each plan-derived field is projected to its schema shape, and the implementation report lists every brief field with its source file and projection.
3. A test runs the real `arch-plan-satellite-network` plan script on the satellite fixture network, then runs `prepare-briefs.ts` on that output, and asserts exit 0 with every brief valid against `page-brief.schema.json`. It runs in `framework:verify:core` or `test:satellite-fixture-network`.
4. The prep-time schema validation added by brief-dilutor-shape stays in place.
5. The write-satellite-content tests, `bun run test:satellite-fixture-network`, `bun run hooks:typecheck` and `bun run framework:verify` pass.
