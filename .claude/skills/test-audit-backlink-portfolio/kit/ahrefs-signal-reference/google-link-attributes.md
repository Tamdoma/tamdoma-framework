---
source_type: search_documentation
citation_key: google-link-attributes
title: "Qualify outbound links"
publisher: "Google Search Central"
citation_string: "Google Search Central, Qualify outbound links, retrieved 2026-05-04"
source_url: "https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links"
retrieved: 2026-05-04
binds_to_subroutines:
  - analysis/ahrefs-spam-signals
---

## Mechanism summary

Google documents `rel="sponsored"` for paid or compensated links and `rel="ugc"` for user-generated content. [15] uses those attributes to avoid treating marked sponsorship or UGC context as spam by itself when Ahrefs `is_spam` is not true.

## Detection-pattern hooks

- [grounded] hook_id=google-link-attributes-sponsored-context -> analysis/ahrefs-spam-signals: treat sponsored links as relationship-labelled links, not automatic spam.
- [grounded] hook_id=google-link-attributes-ugc-context -> analysis/ahrefs-spam-signals: treat UGC links as context-labelled links, not automatic spam.

## Caveats

The attribute identifies link relationship context. It does not prove the link is safe, and it does not override independent toxic-pattern detectors. [11] handles later disavow consensus and sponsored/UGC de-escalation.

## Citation string

Google Search Central, Qualify outbound links, retrieved 2026-05-04

## Source

Google Search Central: https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links
