# Subroutine: validation/post-deploy-live-verify

## Purpose

Use the browser automation operation surface to assert the client payload signature is absent from link-bearing URLs.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `link_plan_path` | path | Link-bearing URL source. |
| `browser_core_entrypoint` | path | Browser-core operation surface. |
| `payload_signature` | string | Signature that must be absent. |

## Procedure

1. Read `_shared/subroutines/connectors/browser-automation.md`.
2. Use the documented `navigate` operation shape.
3. Use the documented `eval` operation shape.
4. Load link-bearing URLs from the link plan.
5. Visit only those URLs.
6. Do not broaden into a crawl.
7. Evaluate DOM/text for payload signature absence.
8. Record one result per URL.
9. Halt on any detected signature.
10. Halt on browser-core invocation-shape mismatch.
11. Preserve operation output in the report.
12. Keep runtime O(number of link insertion URLs).

## Outputs

| Output | Location | Description |
|---|---|---|
| live_verify | report | URL-level absence assertions. |

## Verification

- [ ] Scope is link-bearing URLs only.
- [ ] Browser-core shape is exercised.
- [ ] Detection halts cooldown.

