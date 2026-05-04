---
source_type: vendor_documentation
citation_key: ahrefs-is-spam-field
title: "All backlinks API is_spam field"
publisher: "Ahrefs"
citation_string: "Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04"
source_url: "https://docs.ahrefs.com/docs/api/site-explorer/all-backlinks"
retrieved: 2026-05-04
binds_to_subroutines:
  - analysis/ahrefs-spam-signals
---

## Mechanism summary

The `is_spam` boolean is the Ahrefs-owned spam-domain indicator exposed on the all-backlinks response shape selected by `data/ahrefs-backlinks-pull`. It is a direct vendor signal, not a numeric score. The grader treats `is_spam === true` as the strongest Ahrefs signal, but it reaches `critical` only when another weak-source signal also fires.

## Detection-pattern hooks

- [grounded] hook_id=ahrefs-is-spam-field-direct-signal -> analysis/ahrefs-spam-signals: read `is_spam` as the primary Ahrefs spam-domain boolean.
- [interpretive] hook_id=ahrefs-is-spam-field-corroboration-required -> analysis/ahrefs-spam-signals: require DR, UR, or traffic corroboration before promoting the signal to `critical`.

## Caveats

The field is a classifier bit. It does not disclose Ahrefs' internal threshold, it is not a percentage, and it must not authorize disavow output by itself. Missing or null `is_spam` makes the row `ungraded`.

## Citation string

Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04

## Source

Ahrefs API v3 all-backlinks documentation: https://docs.ahrefs.com/docs/api/site-explorer/all-backlinks
