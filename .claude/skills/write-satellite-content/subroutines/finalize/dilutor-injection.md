# Dilutor Injection

## Purpose

Replace dilutor placeholders and record local placed dilutor URLs.

## Procedure

1. Count `[[DILUTOR_PLACEHOLDER_<N>]]` tokens in the page body.
2. Halt with `DILUTOR_COUNT_MISMATCH` when the count falls outside the anatomy range or planned payload.
3. Read the network ledger snapshot supplied at site start.
4. Halt with `DILUTOR_URL_COLLISION` when a planned URL already appears in the ledger.
5. Replace each placeholder with a Markdown link.
6. Record `{ url, page_slug, site_id, iso_timestamp }` in the per-site manifest.

## Constraint

Do not mutate the network ledger.
