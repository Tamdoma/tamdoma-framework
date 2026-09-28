# Subroutine: validation/post-deploy-live-verify

## Purpose

Use the browser automation operation surface to assert the client link anchors are absent from every resolved route's live URL.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `site_root` | path | Site folder; routes are resolved from its link plan, sitemap, and receipt. |
| `browser_core_entrypoint` | path | Browser-core operation surface. |

## Procedure

1. Read `_shared/subroutines/connectors/browser-automation.md`.
2. Use the documented `navigate` operation shape.
3. Use the documented `eval` operation shape.
4. Resolve the same normalized route list the deploy handoff consumed (`scripts/link-resolution.ts`).
5. Navigate each route's `live_url`.
6. Do not broaden into a crawl.
7. Per route, eval the presence of an anchor whose `href` equals each listed client URL.
8. Record one result per route and link.
9. Halt `LIVE_VERIFY_FAILED` when any anchor is found.
10. Halt on browser-core invocation-shape mismatch.
11. Preserve operation output in the report.
12. Keep runtime O(number of resolved routes times client links).

## Outputs

| Output | Location | Description |
|---|---|---|
| live_verify | report | Per-route anchor-absence assertions. |

## Verification

- [ ] Scope is resolved routes only.
- [ ] Browser-core shape is exercised.
- [ ] Detection halts cooldown.
