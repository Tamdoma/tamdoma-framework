---
source_type: disavow_rule
citation_key: disavow-justification-stance
citation_string: "Google Search Console Help, Disavow links to your site, retrieved 2026-05-03"
source_id: gsc-disavow-help-2026-05-03
required_caveat_field: external_source_caveats
external_source_caveats:
  - "Disavow is an advanced action that should be used carefully."
  - "Reports must preserve analyst-review responsibility when disavow justification is not established."
binds_to_subroutines:
  - report/render-team-report
  - report/render-client-report
---

# Disavow Justification Stance

## Citation string

Google Search Console Help, Disavow links to your site, retrieved 2026-05-03

## External source caveats

Source id: `gsc-disavow-help-2026-05-03`.

Google Search Console frames the disavow tool as an advanced action that should be used carefully. The report banner must preserve that caution when the run does not have a justified disavow status.

The source caveats for report rendering are:

- Disavow should be treated as a narrow cleanup action, not routine link maintenance.
- The action is appropriate only when there is strong reason to believe a considerable number of spammy, artificial, or low-quality links are affecting the site.
- A newly uploaded property list replaces the prior property list, so report language must make review responsibility explicit.

## Trigger semantics

These values are framework-owned `prep/justification-gate` semantics, not caveats from Google Search Central:

| evidence | status |
|---|---|
| `manual-action` | `justified` |
| `known-pbn-history` | `justified` |
| `coordinated-negative-seo-surge` | `unjustified-with-override` |
| `none` | `unjustified-with-override` |

A surge alone never justifies disavow (operator 2026-10-12, fork Q5 5a): a link burst can be organic coverage, and Google neutralizes most unnatural links without a disavow. Upload advice is `recommended` only when `manual-action` or `known-pbn-history` produced `justified`; every other state renders `optional`.

Reports render the caveat banner when `manifest.disavow_justification.status != "justified"` and state upload advice from `disavow_summary.upload_advice`.

## Required caveat field

`external_source_caveats`
