# Editorial Justification Protocol

## Scope

This protocol coordinates `write-network-link-plan`, `write-satellite-content` (content weaver), the satellite-network orchestrator, and `test-audit-satellite-network` for body-position client links.

## Body Link Planning Record

`write-network-link-plan` emits `body_link_planning` only when `client_link.position == "body"`:

```json
{
  "target_slug": "services",
  "suggested_anchor": "Chicago HVAC repair",
  "suggested_anchor_type": "partial_match",
  "context_hint": "Use only if a natural service recommendation sentence exists."
}
```

## Refusal Error

`write-satellite-content` refuses an unnatural body placement with:

```json
{
  "kind": "BODY_LINK_REFUSED",
  "site_id": "site-1",
  "refused_slug": "services",
  "reason": "No natural editorial sentence was available."
}
```

## Re-Invocation Contract

The orchestrator appends `refused_slug` to `excluded_slugs` and re-invokes `write-network-link-plan`. The link planner fully re-derives body-vs-footer assignment from the updated eligible set. Assignments for unrefused pages may change.

Default budget: 3 re-invocations per site.

## Exhaustion Error

When the budget is exhausted before the configured body-position count is met, `write-network-link-plan` emits:

```json
{
  "kind": "BODY_LINK_TARGET_UNSATISFIED",
  "site_id": "site-1",
  "configured_target": 4,
  "achieved_count": 3,
  "refused_slugs": ["services"],
  "re_invocation_count": 3
}
```

The orchestrator surfaces this to `test-audit-satellite-network`.

## Audit Policy

The audit consults the network-level `body_link_target_unsatisfied_policy` value:

- `halt`
- `warn`
- `operator_override`

The link planner does not decide halt-vs-warn.

## Direct Mode

Production network builds reject `mode: "direct"` artifacts from `write-network-link-plan`.
