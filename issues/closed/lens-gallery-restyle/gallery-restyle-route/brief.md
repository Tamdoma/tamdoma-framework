# Brief: gallery-restyle-route

## What

A new `dev-lens-connector` route `restyle: [connectors/restyle]` repaints the gallery of the active published mockup round in place: same round number, same reviewed files, same review link. Deterministic scripts check the round, regenerate `index.html` from the handoff's presentation into the round's uploaded set, and rewrite the round's `publish.json` after a verified upload. The subroutine sequences those scripts around the existing `bun run integration lens upload` and an identity round-trip that also checks the new style. The four blueprints with a `lens-client-review` phase name restyle as a same-phase dispatch while the review checkpoint is pending.

This leaf depends on `gallery-brand-required` and consumes its generator that refuses incomplete presentations and its font-delivery gate covering `index.html`. (B,A)

## Why

Tamdoma/tamdoma-framework#401: korvat's round 1 gallery went live with the default palette, and no supported path can restyle it. A publish rerun becomes refine round 2 and halts `REVIEW_EVIDENCE_STALE`, and hand-regenerating `index.html` leaves `publish.json` hashes stale.

## Done-criteria

1. The restyle preparation refuses with a message naming the cause, and changes no file, when the active round has no `publish.json`, when any newer `round-NNN` folder exists (complete or not), or when any reviewed path in that `publish.json` (the published HTML except `index.html` plus its local dependency closure, a dependency shared with the gallery included) is missing from `_lens-publish/round-NNN/` or differs in SHA-256.
2. On a valid round, the preparation writes a new `index.html` into `_lens-publish/round-NNN/` built from the handoff presentation. It shows the same round number and links exactly the round's published HTML in published order, even when the workspace selection changed after that round was published. Every reviewed file stays byte-identical, and gallery-only assets the new index no longer references are removed.
3. After a verified upload, the round's `publish.json` holds the new `index.html` and gallery-only asset hashes. Its round number, reviewed paths and hashes, review record and review-link URL are unchanged. `session.json` and `review-link.latest.json` are untouched.
4. Running the preparation again after an interruption at any point (after preparation, after upload, after the `publish.json` rewrite) passes the source check and reaches the same final files and `publish.json`.
5. `dev-lens-connector` declares route `restyle: [connectors/restyle]`, and `connectors/restyle` runs no `ensure-review-link` and reports the recorded review link. Its identity round-trip requires the served gallery to carry the presentation's style declarations as well as the title and links, and a mismatch halts `MOCKUP_CONTENT_NOT_SERVED`. The `lens-client-review` checkpoint contract in the ecommerce, local-business and national-brand website blueprints and the advertising landing-page blueprint names `route: restyle` as a same-phase dispatch legal while the gate is pending.
