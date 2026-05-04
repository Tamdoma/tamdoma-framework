---
source_type: vendor_documentation
citation_key: ahrefs-traffic
title: "Organic traffic metrics"
publisher: "Ahrefs"
citation_string: "Ahrefs, Organic traffic metrics, retrieved 2026-05-04"
source_url: "https://docs.ahrefs.com/docs/api/site-explorer/all-backlinks"
retrieved: 2026-05-04
binds_to_subroutines:
  - analysis/ahrefs-spam-signals
---

## Mechanism summary

The normalized backlink row carries Ahrefs traffic values selected from the all-backlinks response. [15] uses `traffic` as a weak-source support signal: zero traffic can corroborate other weak-source evidence, while meaningful traffic can support clean editorial-looking links.

## Detection-pattern hooks

- [grounded] hook_id=ahrefs-traffic-source-visibility -> analysis/ahrefs-spam-signals: use `traffic` as a source-visibility signal.
- [interpretive] hook_id=ahrefs-traffic-zero-corroboration -> analysis/ahrefs-spam-signals: treat zero traffic as corroboration only when paired with the ordered rules' other Ahrefs signals.

## Caveats

Traffic estimates are not exact and are not spam verdicts. Missing traffic can occur for legitimate pages, so the grader uses `traffic` alongside authority and spam-domain fields rather than as a hard gate.

## Citation string

Ahrefs, Organic traffic metrics, retrieved 2026-05-04

## Source

Ahrefs API v3 all-backlinks documentation: https://docs.ahrefs.com/docs/api/site-explorer/all-backlinks
