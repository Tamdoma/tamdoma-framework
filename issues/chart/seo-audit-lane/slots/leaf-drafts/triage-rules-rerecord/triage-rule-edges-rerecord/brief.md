# Brief: triage-rule-edges-rerecord

## What

Adds the hand-written bundle `.claude/skills/test-audit-technical-seo/kit/fixtures/triage-inventory-rows/`: one ordinary row per inventory category (`internal-link` to a 2xx target, a 3xx target and a robots-blocked external host; `canonical` self; empty pagination; `h1`; `page-title`; `content-quality`; `image-asset`; a `javascript-rendering` row with `JS Error` 0 and only a word-count change) and one missing-CSP row, with no real client text (B F2, D G1). Then re-records `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges` on its unchanged bundle and records the new `triage-inventory-rows` case, each captured into a scratch directory outside the repo and copied in after its checks pass (B F1). Consumes the Rule Table and Process text of `healthy-inventory-rules` and `csp-report-only-wording`, the JS fact of `js-error-count` (the new bundle's JS row) and the sitemap-rule text in `spider-findings-ingest.md` of `sitemap-child-member` (D G1, G10). Observable: the committed triage recordings reflect the current triage instructions, and a recorded run shows how the model files each inventory category and the missing-CSP wording.

## Why

The four blockers change model-facing inputs of this recording family, so its recorded plan stops being evidence of the current rules (signpost 5a). The existing bundle holds only `internal-link` among the eight categories and no CSP row (B F2, D G1), so the new case is the only recorded run of the new rows.

## Done-criteria

1. Each recording's `meta.json` names its capture command with a scratch `--dest`, and a `source_revision` equal to the capture head; at capture time `git merge-base --is-ancestor <commit> HEAD` holds for the landed commit on main of each of `js-error-count`, `healthy-inventory-rules`, `csp-report-only-wording` and `sitemap-child-member` (D G4). Proof: the capture report, and the provenance cases in `bun run test:technical-page-inventory`.
2. The recorded `findings.json` of each case equals the script ingest of its bundle on the capture head (fact integrity). Proof: the leaf's replay cases in the same suite.
3. The reviewing seat reads both recorded plans: how each inventory category was counted, what happened to the 404 `XML Sitemap` link and `/noindex-nonmember/` in the edges bundle, and the missing-CSP wording, with no expected value on the model's choice (B F3, D G2). The report states what stays unproven (index sitemaps, pagespeed data, 3xx targets on the extended tier).
