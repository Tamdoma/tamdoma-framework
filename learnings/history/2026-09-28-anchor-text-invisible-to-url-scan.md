# 2026-09-28 — anchor text invisible to URL scan

## Case

readable-outbound-links review (slot A, nit N2): `assertClaimBindings` in
`write-satellite-content/scripts/content-weaver-contract.ts` scans
`linkStripped` (body minus link spans) for `RAW_URL_IN_TEXT` and sentence-scans
`prose` (with anchors) only for numbers. Anchor text itself is never URL-scanned.

## Evidence

`[https://www.google.com/maps/place/X](that-gbp-url)` passes every check yet
renders a raw URL in reader-visible text, against the "raw URLs never appear in
reader text" rule. `DILUTOR_ANCHOR_IS_URL` covers dilutor anchors only.

## Learning

A validator with separate "stripped" and "reader" views must run every
reader-visible-text rule on the view that includes anchors, or audit which view
each rule scans. When a check is added to one view, ask which other rendered
text (anchors, alt text, footers) escapes it.

Deferred as a nit: fixing it needs a criteria-level decision on whether anchors
may be URLs.

Applied 2026-12-01 by commit 01dadd26c7: the raw-URL scan of the link-stripped view was removed, and nothing reads linkStripped
