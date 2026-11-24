# Leaf split

## Question

How is the chart's work split into leaves and completion owners?

### Carries

Signpost 6a (N3 holds only the leaves porting the walk's fixes). shapes.md "Handoff tree": one completion owner per GitHub report.

## Findings

- A: 7 leaves; B: 8 after merging gates-run-once with the specimen deletion (D17); C: 5 bundled leaves.
- Bundling #812 with #824 or #813 with #814 ties unrelated verify areas, and #814 adds model-facing prose (B D16, D18). One CSP leaf would hold font and output work behind N3 (B D15).

## Taken

A's pick under autopilot, 2026-11-22: one standalone issue per completion owner. Now: runner-names-unbound-route (#812), one-gate-path (#824), check16-reads-imports (#813), inline-markdown-refuses-blocks (#814), csp-finds-fonts-and-outputs (#825). After N3: csp-embed-notes (#810, blocked by csp-finds-fonts-and-outputs, consuming its discovery function), parity-mockup-scope (#809), tailwind-v4-guide (#811). #810's font part lands in csp-finds-fonts-and-outputs; #810 closes when csp-embed-notes completes. Reason: each report closes when its own fix lands, and N3 holds only the three porting leaves. Rejected: C's bundles (merge overhead is lower than a red bundle blocking an unrelated fix).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- inline-markdown-refuses-blocks is blocked by check16-reads-imports (shared `typescript-resolve.js`).
- csp-embed-notes, parity-mockup-scope and tailwind-v4-guide are not written to issues/open until N3 is recorded (B A1).
