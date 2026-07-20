# Anchor Text Probe

## Purpose

Run the deterministic YES/NO compatibility probe for a planned body anchor and the generator-emitted host paragraph.

## Procedure

1. Seed the probe with `sha256(<page-seed>:link-injection-probe:<anchor-text>)`.
2. Run at temperature 0 through the selected provider.
3. Require a response with `YES` or `NO` plus a short rationale.
4. Cache responses per `(page_slug, anchor_text)` during the run.
5. On `NO`, return refusal reason `anchor_text_mismatch`.

## Output

Return the probe response for manifest evidence and refusal rendering.
