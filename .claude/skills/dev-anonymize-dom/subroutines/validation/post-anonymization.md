---
name: validation/post-anonymization
parent_skill: dev-anonymize-dom
version: "1.0.0"
description: Validate post-mutation anonymizer outputs before success is reported.
---

# Subroutine: validation/post-anonymization

## Purpose

Validate anonymized output before success artifacts are trusted by audit or deploy leaves. Verification uses residual scans and schema validation; pairwise cross-site comparison stays in the audit skill.

## Checks

1. Scan HTML for residual generator meta tags and configured framework fingerprint attributes.
2. Scan HTML, CSS, JS, and SVG for residual `_astro/` references.
3. Scan HTML/SVG `class=""` attributes for residual Tailwind primitive prefixes.
4. Confirm inner asset filenames include a site-seeded eight-hex content hash.
5. Confirm summary, report, and failure artifacts validate against their schemas.
6. Confirm network filename ledger append observed no collision for the current site.

## Output

- `verification-report.json` when invoked as a standalone validation target.
- Typed anonymizer halt when any required check fails.
