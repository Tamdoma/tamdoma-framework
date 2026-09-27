# Anchor Text Probe

## Purpose

Judge in-session whether a body anchor fits its target. No model call, no seed, no cache: the verdict is evidence written by the same session that wrote the body.

## Procedure

For every link the final body carries — injected client link, dilutor links and body links alike — record one judgment:

- `anchor_text`, `target_url`: copied verbatim from the link.
- `verdict`: `YES` when the anchor honestly describes the target in this paragraph's context; `NO` only when the anchor is truly incompatible — honest substitutes like renaming the link or moving the host are tried first.
- `rationale`: one short sentence.
- `session_id`, `tool_use_id`: this session's ids.

Write the judgments plus `anchor_judgments_body_sha256` — the sha256 of the assembled final body they cover — into the page evidence. Assembly checks every body link has a matching judgment and that the hash covers the body; verify rejects a stale hash or a changed target as a `links` finding. A `NO` verdict records refusal reason `anchor_text_mismatch`.

## Output

The `anchor_judgments` array and `anchor_judgments_body_sha256` in the page evidence.
