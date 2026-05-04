---
source_type: vendor_documentation
citation_key: ahrefs-link-attributes
title: "All backlinks API link attributes"
publisher: "Ahrefs"
citation_string: "Ahrefs, All backlinks API link attributes, retrieved 2026-05-04"
source_url: "https://docs.ahrefs.com/docs/api/site-explorer/all-backlinks"
retrieved: 2026-05-04
binds_to_subroutines:
  - analysis/ahrefs-spam-signals
---

## Mechanism summary

The all-backlinks response shape includes link context fields such as `link_type`, `is_nofollow`, `is_ugc`, `is_sponsored`, `is_redirect`, and `is_dofollow`. `csv-normalise` maps those booleans into `BacklinkRow.rel_attributes` plus `is_redirect`, so the grader can distinguish followed editorial links from marked sponsored, UGC, nofollow, and redirect links.

## Detection-pattern hooks

- [grounded] hook_id=ahrefs-link-attributes-followed-context -> analysis/ahrefs-spam-signals: require followed-link context for weak-source escalation rules.
- [grounded] hook_id=ahrefs-link-attributes-sponsored-ugc-context -> analysis/ahrefs-spam-signals: grade properly attributed sponsored or UGC links as `low` when `is_spam !== true`.

## Caveats

Link attributes describe relationship and delivery context. They do not prove quality on their own. A sponsored or UGC attribute can reduce over-flagging risk, but it does not erase other detector findings; [11] applies the stricter multi-detector disavow gate later.

## Citation string

Ahrefs, All backlinks API link attributes, retrieved 2026-05-04

## Source

Ahrefs API v3 all-backlinks documentation: https://docs.ahrefs.com/docs/api/site-explorer/all-backlinks
