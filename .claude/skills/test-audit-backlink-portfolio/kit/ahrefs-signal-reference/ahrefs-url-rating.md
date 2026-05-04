---
source_type: vendor_documentation
citation_key: ahrefs-url-rating
title: "URL Rating"
publisher: "Ahrefs"
citation_string: "Ahrefs, URL Rating, retrieved 2026-05-04"
source_url: "https://ahrefs.com/seo/glossary/url-rating"
retrieved: 2026-05-04
binds_to_subroutines:
  - analysis/ahrefs-spam-signals
---

## Mechanism summary

URL Rating is Ahrefs' page-level link-strength metric. [15] consumes `url_rating_source` from the normalized backlink row to identify very weak source pages and to separate modest-authority low-risk links from links that need analyst attention.

## Detection-pattern hooks

- [grounded] hook_id=ahrefs-url-rating-page-strength -> analysis/ahrefs-spam-signals: use `url_rating_source` as page-level authority evidence.
- [interpretive] hook_id=ahrefs-url-rating-weak-source-corroboration -> analysis/ahrefs-spam-signals: use very low UR only as one weak-source signal in the ordered grading rules.

## Caveats

UR is an authority signal, not a spam verdict. A low value can reflect a new or obscure legitimate page. The rule set therefore combines UR with `is_spam`, DR, traffic, and link attributes.

## Citation string

Ahrefs, URL Rating, retrieved 2026-05-04

## Source

Ahrefs glossary, URL Rating: https://ahrefs.com/seo/glossary/url-rating
