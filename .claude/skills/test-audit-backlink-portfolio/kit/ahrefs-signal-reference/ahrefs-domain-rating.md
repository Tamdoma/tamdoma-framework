---
source_type: vendor_documentation
citation_key: ahrefs-domain-rating
title: "Domain Rating"
publisher: "Ahrefs"
citation_string: "Ahrefs, Domain Rating, retrieved 2026-05-04"
source_url: "https://ahrefs.com/seo/glossary/domain-rating"
retrieved: 2026-05-04
binds_to_subroutines:
  - analysis/ahrefs-spam-signals
---

## Mechanism summary

Domain Rating is Ahrefs' domain-level link-strength metric. In [15], `domain_rating_source` is used as a weak-source support signal rather than as a standalone spam verdict. Very low DR can corroborate `is_spam === true`, while modest DR can support a `low` grade when URL Rating is not near zero.

## Detection-pattern hooks

- [grounded] hook_id=ahrefs-domain-rating-source-strength -> analysis/ahrefs-spam-signals: use `domain_rating_source` as a source-strength signal.
- [interpretive] hook_id=ahrefs-domain-rating-weak-source-corroboration -> analysis/ahrefs-spam-signals: treat DR below the rule threshold as weak-source corroboration, not as a standalone disavow reason.

## Caveats

DR is not a spam metric, and low DR is common for small legitimate sites. The grader uses it only in combination with other field-real signals and never as a single-detector disavow authorization.

## Citation string

Ahrefs, Domain Rating, retrieved 2026-05-04

## Source

Ahrefs glossary, Domain Rating: https://ahrefs.com/seo/glossary/domain-rating
