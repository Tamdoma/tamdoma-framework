# Validate the identity consumers resolve (2026-10-18)

## Case

Review B of framework `frozen-assignment`, head `1482b08fc885eff4d039ce228df4e4fc2e3e985d`, found that init checked distinct account IDs on selected pool rows but published only labels. The pool schema permits the same label on different accounts. Both real consumers resolve a label with the first matching pool entry.

## Evidence

`review-B.md` F1 under `issues/open/satellite-hosting-assignment/frozen-assignment/frozen-assignment/` records the trace from operator config through init, purchase approval and deploy. Three sites with four distinct accounts and pool labels `[a,a,c,d]` passed init while the first two sites resolved to the first account.

`check review-label-resolution-valid: 0 implementation/check-review-label-resolution-valid-1792285359817-3940205.log` observed that result through production init and both consumers. The log resides under that leaf. Reproduction commit `6e203488b` failed before fix `ed2c6332d`, then passed. The repair resolves the completed config's labels before checking distinct accounts and publishing.

## Learning

When reviewing an identity invariant, trace what is persisted and how each consumer resolves it. Distinct producer selections do not prove distinct consumer identities if publication projects them onto non-unique references. Validate the completed candidate through the consumer's resolution semantics before publication.

This is a review judgment across producer/consumer contracts, not a fixed source pattern. The earlier bound-identity-normalization lesson concerns path-string normalization. This case instead loses identity by projecting distinct pool rows onto repeated labels.
