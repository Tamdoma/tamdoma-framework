# Post-Weave Validation

## Purpose

Validate all output artifacts before the site is considered woven.

## Procedure

1. Confirm every sitemap page has `pages/<slug>.md`.
2. Validate every page front matter against `data/page-frontmatter.schema.json`.
3. Run `assertNoSilentlyDroppedClientLinks` to confirm every `client_link` is present in manifest links or in `refusals.json`.
4. Run `assertClientLinkSourceParity` against the serialized `pages/<slug>.md` bytes, requiring the exact injected client-link form for every non-refused page and no remaining body-link sentinel on any page.
5. Validate `weave-manifest.json` and `refusals.json` against schemas.
6. Re-render refusals and halt with `REFUSALS_RENDERING_DRIFT` if bytes differ.
7. Confirm banned tokens are absent from emitted page bodies.
8. Confirm placed dilutor URLs are unique against the site-start ledger snapshot.

## Output

Return a validation report or halt with the first contract violation after collecting the relevant evidence.
